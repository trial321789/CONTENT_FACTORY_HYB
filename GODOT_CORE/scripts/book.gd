extends Node3D

# =====================================================
# THE MAGIC POP-UP BOOK
# Leather storybook that glows, opens and releases a
# pop-up diorama with golden particles.
# =====================================================

const Gfx = preload("res://scripts/gfx.gd")

var state := {
	"glow": 0.0,
	"open": 0.0,
	"magic": 0.0
}

var _cover_hinge: Node3D
var _popup_layers: Array = []
var _particles: Array = []
var _light: OmniLight3D

func _ready() -> void:
	_build()

func _build() -> void:
	var leather := Gfx.standard(Color(0.24, 0.08, 0.12), 0.6)
	var gold := StandardMaterial3D.new()
	gold.albedo_color = Color(0.8, 0.62, 0.28)
	gold.metallic = 0.7
	gold.roughness = 0.35
	var parchment := Gfx.standard(Color(0.92, 0.86, 0.72), 0.95)

	# Base cover.
	var base := MeshInstance3D.new()
	var base_box := BoxMesh.new()
	base_box.size = Vector3(0.96, 0.05, 0.68)
	base.mesh = base_box
	base.position.y = 0.025
	base.material_override = leather
	add_child(base)

	# Page block.
	var pages := MeshInstance3D.new()
	var pages_box := BoxMesh.new()
	pages_box.size = Vector3(0.88, 0.07, 0.6)
	pages.mesh = pages_box
	pages.position = Vector3(0.02, 0.08, 0)
	pages.material_override = parchment
	add_child(pages)

	# Painted page glow.
	var page_glow := Gfx.billboard(Gfx.glow_texture(128, Color(1.0, 0.85, 0.45)), 0.9)
	page_glow.rotation.x = -PI / 2.0
	page_glow.position = Vector3(0, 0.13, 0)
	add_child(page_glow)
	_particles.append({ "node": page_glow, "is_page": true })

	# Top cover, hinged at the back edge.
	_cover_hinge = Node3D.new()
	_cover_hinge.position = Vector3(0, 0.12, -0.32)
	add_child(_cover_hinge)

	var cover := MeshInstance3D.new()
	var cover_box := BoxMesh.new()
	cover_box.size = Vector3(0.96, 0.045, 0.68)
	cover.mesh = cover_box
	cover.position = Vector3(0, 0, 0.34)
	cover.material_override = leather
	_cover_hinge.add_child(cover)

	var trim := MeshInstance3D.new()
	var trim_box := BoxMesh.new()
	trim_box.size = Vector3(0.86, 0.02, 0.58)
	trim.mesh = trim_box
	trim.position = Vector3(0, 0.025, 0.34)
	trim.material_override = gold
	_cover_hinge.add_child(trim)

	# Pop-up diorama layers.
	var moon := MeshInstance3D.new()
	var moon_mesh := CylinderMesh.new()
	moon_mesh.top_radius = 0.13
	moon_mesh.bottom_radius = 0.13
	moon_mesh.height = 0.012
	moon.mesh = moon_mesh
	moon.rotation.x = PI / 2.0
	moon.position.y = 0.16
	moon.material_override = Gfx.standard(Color(1.0, 0.95, 0.8), 0.5, Color(1.0, 0.85, 0.5), 1.2)

	var moon_pivot := Node3D.new()
	moon_pivot.position = Vector3(0, 0.12, -0.14)
	moon_pivot.add_child(moon)
	add_child(moon_pivot)
	_popup_layers.append({ "node": moon_pivot, "tilt": -0.05 })

	var hills := Node3D.new()
	for side in [-1, 1]:
		var hill := MeshInstance3D.new()
		var hill_mesh := SphereMesh.new()
		hill_mesh.radius = 1.0
		hill_mesh.height = 2.0
		hill.mesh = hill_mesh
		hill.scale = Vector3(0.3, 0.14, 0.05)
		hill.position = Vector3(side * 0.16, 0.1, 0)
		hill.material_override = Gfx.standard(Color(0.18, 0.36, 0.3), 0.9)
		hills.add_child(hill)

	var hills_pivot := Node3D.new()
	hills_pivot.position = Vector3(0, 0.12, 0.02)
	hills_pivot.add_child(hills)
	add_child(hills_pivot)
	_popup_layers.append({ "node": hills_pivot, "tilt": -0.12 })

	# Golden particles.
	var particle_tex := Gfx.glow_texture(64, Color(1.0, 0.88, 0.5))

	for i in 26:
		var sprite := Gfx.billboard(particle_tex, 0.07 + (i % 4) * 0.02)
		add_child(sprite)
		_particles.append({
			"node": sprite,
			"is_page": false,
			"offset": float(i) / 26.0,
			"speed": 0.25 + (i % 5) * 0.06,
			"radius": 0.05 + (i % 6) * 0.045,
			"phase": i * 1.7
		})

	# Warm glow light.
	_light = OmniLight3D.new()
	_light.light_color = Color(1.0, 0.78, 0.42)
	_light.omni_range = 5.0
	_light.position = Vector3(0.1, 0.6, 0.1)
	add_child(_light)

func update(time: float) -> void:
	_cover_hinge.rotation.x = -state.open * 1.95

	for layer in _popup_layers:
		var pivot: Node3D = layer.node
		var tilt: float = layer.tilt
		pivot.rotation.x = -PI / 2.0 + state.open * (PI / 2.0 + tilt)
		pivot.scale = Vector3.ONE * (0.001 + state.open)
		pivot.rotation.y = sin(time * 0.8) * 0.03

	_light.light_energy = state.glow * 1.2 + state.open * 0.3 + state.magic * 1.4

	for p in _particles:
		var node: MeshInstance3D = p.node
		var mat: StandardMaterial3D = node.material_override

		if p.is_page:
			mat.albedo_color.a = state.glow * 0.6 + state.magic * 0.3
			continue

		var cycle := fmod(time * p.speed + p.offset, 1.0)

		node.position = Vector3(
			sin(time * 1.4 + p.phase) * p.radius,
			0.15 + cycle * 1.1,
			cos(time * 1.1 + p.phase) * p.radius * 0.7
		)

		mat.albedo_color.a = state.magic * sin(cycle * PI) * 0.9
