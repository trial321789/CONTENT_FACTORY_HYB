extends Node3D

# =====================================================
# MOONLIT FOREST ENVIRONMENT
# Ground, path, pine trees, instanced swaying grass,
# flowers, rocks and drifting fireflies.
# =====================================================

const Gfx = preload("res://scripts/gfx.gd")

var state := {
	"gather": 0.0,
	"magic": 0.0,
	"gather_target": Vector3(0.9, 0.6, -0.5)
}

var path_curve := Curve3D.new()

var _fireflies: Array = []
var _magic_materials: Array = []
var _trees: Array = []
var _flowers: Array = []

func _ready() -> void:
	_build()

func _build() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 9021

	# ---------- path ----------

	var waypoints := [
		Vector3(-3.0, 0, 2.8),
		Vector3(-2.2, 0, 2.0),
		Vector3(-1.4, 0, 1.2),
		Vector3(-0.6, 0, 0.6),
		Vector3(-0.1, 0, 0.3),
		Vector3(0.0, 0, 0.55)
	]

	for point in waypoints:
		path_curve.add_point(point)

	# ---------- ground ----------

	var ground := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(40, 40)
	ground.mesh = plane

	var ground_mat := Gfx.standard(Color(0.07, 0.13, 0.11), 1.0)
	ground.material_override = ground_mat
	ground.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ground)

	# ---------- path ribbon ----------

	var length := path_curve.get_baked_length()
	var samples := PackedVector3Array()

	for i in 48:
		samples.append(path_curve.sample_baked(length * i / 47.0))

	var path_mesh := Gfx.ribbon(samples, 0.85, 0.02)

	var path_instance := MeshInstance3D.new()
	path_instance.mesh = path_mesh
	path_instance.material_override = Gfx.standard(Color(0.32, 0.29, 0.22), 1.0)
	path_instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(path_instance)

	# ---------- trees ----------

	var trunk_mat := Gfx.standard(Color(0.18, 0.11, 0.07), 0.95)
	var canopy_mats := [
		Gfx.standard(Color(0.05, 0.15, 0.12), 0.9),
		Gfx.standard(Color(0.07, 0.19, 0.15), 0.9),
		Gfx.standard(Color(0.04, 0.12, 0.11), 0.9)
	]

	var tree_spots := [
		Vector3(-4.6, 0, -3.2), Vector3(-3.4, 0, -1.0), Vector3(-5.2, 0, 1.2),
		Vector3(3.2, 0, -2.6), Vector3(4.6, 0, 0.2), Vector3(3.0, 0, 2.2),
		Vector3(-2.6, 0, -5.6), Vector3(2.2, 0, -5.2), Vector3(0.6, 0, -7.2),
		Vector3(-6.4, 0, -4.8), Vector3(6.0, 0, -3.8), Vector3(4.2, 0, 4.8),
		Vector3(-6.0, 0, 3.4), Vector3(3.8, 0, 2.6)
	]

	for i in tree_spots.size():
		var tree := _make_tree(
			trunk_mat,
			canopy_mats[i % canopy_mats.size()],
			0.9 + rng.randf() * 0.9
		)
		tree.position = tree_spots[i]
		tree.rotation.y = rng.randf() * TAU
		add_child(tree)
		_trees.append({"node": tree, "phase": rng.randf() * TAU})

	# Hero tree beside the book.
	var old_tree := _make_tree(trunk_mat, canopy_mats[1], 1.8)
	old_tree.position = Vector3(2.1, 0, -1.4)
	add_child(old_tree)
	_trees.append({"node": old_tree, "phase": 1.4})

	# Distant background trees for depth.
	for i in 22:
		var distant := _make_tree(trunk_mat, canopy_mats[2], 1.2 + rng.randf() * 0.8)
		distant.position = Vector3(-12 + rng.randf() * 24, 0, -9 - rng.randf() * 6)
		add_child(distant)

	# ---------- instanced grass ----------

	var blade := QuadMesh.new()
	blade.size = Vector2(0.05, 0.3)

	var multimesh := MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.mesh = blade
	multimesh.instance_count = 320

	for i in 320:
		var basis := Basis(Vector3.UP, rng.randf() * TAU)
		var scale := 0.6 + rng.randf() * 0.6
		basis = basis.scaled(Vector3(scale, scale, scale))
		var origin := Vector3(rng.randf_range(-8, 8), 0.15 * scale, rng.randf_range(-6, 1.6))
		multimesh.set_instance_transform(i, Transform3D(basis, origin))

	var grass := MultiMeshInstance3D.new()
	grass.multimesh = multimesh

	var wind := ShaderMaterial.new()
	wind.shader = preload("res://shaders/grass_wind.gdshader")
	grass.material_override = wind
	grass.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(grass)

	# ---------- flowers ----------

	var stem_mat := Gfx.standard(Color(0.2, 0.32, 0.22), 0.9)

	for i in 26:
		var x := rng.randf_range(-4.5, 4.5)
		var z := rng.randf_range(-4.0, 2.0)

		if Vector2(x - 0.6, z + 0.5).length() < 1.1:
			continue

		var flower := Node3D.new()
		flower.position = Vector3(x, 0, z)

		var stem := MeshInstance3D.new()
		var stem_mesh := CylinderMesh.new()
		stem_mesh.top_radius = 0.012
		stem_mesh.bottom_radius = 0.016
		stem_mesh.height = 0.26
		stem.mesh = stem_mesh
		stem.position.y = 0.13
		stem.material_override = stem_mat
		flower.add_child(stem)

		var head_mat: StandardMaterial3D
		var magic := i % 3 == 0

		if magic:
			head_mat = StandardMaterial3D.new()
			head_mat.albedo_color = Color(1.0, 0.85, 0.48)
			head_mat.emission_enabled = true
			head_mat.emission = Color(1.0, 0.7, 0.25)
			head_mat.emission_energy_multiplier = 0.2
			_magic_materials.append(head_mat)
		else:
			head_mat = StandardMaterial3D.new()
			head_mat.albedo_color = Color(0.72, 0.55, 0.83)
			head_mat.emission_enabled = true
			head_mat.emission = Color(0.35, 0.18, 0.5)
			head_mat.emission_energy_multiplier = 0.25

		var head := MeshInstance3D.new()
		var head_mesh := SphereMesh.new()
		head_mesh.radius = 0.05
		head_mesh.height = 0.1
		head.mesh = head_mesh
		head.position.y = 0.27
		head.material_override = head_mat
		flower.add_child(head)

		add_child(flower)
		_flowers.append({"node": flower, "phase": rng.randf() * TAU})

	# ---------- rocks ----------

	for i in 9:
		var rock := MeshInstance3D.new()
		var rock_mesh := SphereMesh.new()
		rock_mesh.radius = 1.0
		rock_mesh.height = 2.0
		rock.mesh = rock_mesh
		rock.material_override = Gfx.standard(Color(0.13, 0.16, 0.18), 0.95)
		rock.position = Vector3(rng.randf_range(-5, 5), 0.05, rng.randf_range(-4.5, 1.5))
		rock.scale = Vector3(0.16 + rng.randf() * 0.2, 0.08 + rng.randf() * 0.08, 0.18 + rng.randf() * 0.2)
		rock.rotation.y = rng.randf() * TAU
		add_child(rock)

	# ---------- fireflies ----------

	var glow := Gfx.glow_texture(96, Color(1.0, 0.92, 0.55))

	for i in 18:
		var sprite := Gfx.billboard(glow, 0.34)
		sprite.position = Vector3(
			rng.randf_range(-2.5, 3.0),
			rng.randf_range(0.5, 2.3),
			rng.randf_range(-3.0, 2.0)
		)
		add_child(sprite)
		_fireflies.append({
			"node": sprite,
			"base": sprite.position,
			"radius": 0.25 + rng.randf() * 0.6,
			"speed": 0.25 + rng.randf() * 0.4,
			"phase": rng.randf() * TAU
		})

func _make_tree(trunk_mat: Material, canopy_mat: Material, scale: float) -> Node3D:
	var tree := Node3D.new()
	tree.scale = Vector3.ONE * scale

	var trunk := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.07
	cyl.bottom_radius = 0.15
	cyl.height = 1.3
	trunk.mesh = cyl
	trunk.position.y = 0.65
	trunk.material_override = trunk_mat
	tree.add_child(trunk)

	for i in 3:
		var cone := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.0
		cm.bottom_radius = 0.8 - i * 0.17
		cm.height = 1.05
		cone.mesh = cm
		cone.position.y = 1.1 + i * 0.5
		cone.rotation.y = i * 0.6
		cone.material_override = canopy_mat
		tree.add_child(cone)

	return tree

func update(time: float) -> void:
	for firefly in _fireflies:
		var base: Vector3 = firefly.base
		var radius: float = firefly.radius
		var speed: float = firefly.speed
		var phase: float = firefly.phase

		var orbit := Vector3(
			cos(time * speed + phase) * radius,
			sin(time * speed * 1.4 + phase * 2.0) * 0.22,
			sin(time * speed * 0.8 + phase) * radius
		)

		var node: MeshInstance3D = firefly.node
		var gather: float = state.gather

		node.position = (base + orbit).lerp(state.gather_target + orbit * 0.5, gather)

		var pulse := 0.55 + 0.45 * sin(time * 2.2 + phase)
		var mat: StandardMaterial3D = node.material_override
		mat.albedo_color.a = (0.35 + pulse * 0.45) * (1.0 + state.magic * 0.4)
		node.scale = Vector3.ONE * (0.8 + pulse * 0.3)

	for tree in _trees:
		var node: Node3D = tree.node
		node.rotation.z = sin(time * 0.5 + tree.phase) * 0.008

	for flower in _flowers:
		var node: Node3D = flower.node
		node.rotation.z = sin(time * 1.1 + flower.phase) * 0.06

	for mat in _magic_materials:
		mat.emission_energy_multiplier = 0.2 + state.magic * 2.0
