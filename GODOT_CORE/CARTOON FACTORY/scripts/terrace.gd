extends Node3D

# =====================================================
# TERRACE ENVIRONMENT
# Outdoor terrace: stone floor, cream house wall with a
# window, wooden railing, table, chair, plant and clouds.
# =====================================================

const Gfx = preload("res://scripts/gfx.gd")

var table_position := Vector3(1.15, 0, 0.3)
var table_height := 0.78
var table_node: Node3D

func _ready() -> void:
	_build()

func _box(parent: Node3D, mat: Material, pos: Vector3, size: Vector3) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size

	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	return mi

func _cylinder(parent: Node3D, mat: Material, pos: Vector3, top: float, bottom: float, height: float) -> MeshInstance3D:
	var mesh := CylinderMesh.new()
	mesh.top_radius = top
	mesh.bottom_radius = bottom
	mesh.height = height

	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	return mi

func _sphere(parent: Node3D, mat: Material, pos: Vector3, scl: Vector3) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = 1.0
	mesh.height = 2.0

	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.scale = scl
	parent.add_child(mi)
	return mi

func _build() -> void:
	var stone := Gfx.standard(Color(0.62, 0.52, 0.42), 0.95)
	var stone_dark := Gfx.standard(Color(0.58, 0.48, 0.38), 0.95)
	var cream := Gfx.standard(Color(0.82, 0.74, 0.6), 0.9)
	var wood := Gfx.standard(Color(0.52, 0.32, 0.16), 0.8)
	var wood_dark := Gfx.standard(Color(0.38, 0.22, 0.1), 0.85)
	var leaf := Gfx.standard(Color(0.2, 0.45, 0.25), 0.85)
	var cloud := Gfx.standard(Color(0.95, 0.96, 1.0), 1.0)

	# Floor.
	_box(self, stone, Vector3(0, -0.1, 0), Vector3(16, 0.2, 12))

	for i in 6:
		_box(self, stone_dark, Vector3(-6 + i * 2.4, 0.005, 2.5), Vector3(2.2, 0.02, 6.5))

	# House wall on the left.
	_box(self, cream, Vector3(-4.2, 2.2, -1.4), Vector3(0.4, 4.4, 7))
	_box(self, cream, Vector3(-2.6, 2.2, -3.2), Vector3(7, 4.4, 0.4))

	# Window on the back wall.
	_box(self, wood_dark, Vector3(-3.6, 2.2, -2.95), Vector3(1.8, 1.5, 0.12))
	_box(self, Gfx.standard(Color(0.5, 0.72, 0.85), 0.3), Vector3(-3.6, 2.2, -2.9), Vector3(1.6, 1.3, 0.1))
	_box(self, wood_dark, Vector3(-3.6, 2.2, -2.84), Vector3(0.08, 1.3, 0.06))
	_box(self, wood_dark, Vector3(-3.6, 2.2, -2.84), Vector3(1.6, 0.08, 0.06))

	# Railing along the terrace edge.
	var rail_z := -3.0

	for i in 9:
		_cylinder(self, wood, Vector3(-3 + i * 1.05, 0.5, rail_z), 0.055, 0.07, 1.0)

	_box(self, wood, Vector3(1.2, 0.98, rail_z), Vector3(9.4, 0.09, 0.14))
	_box(self, wood, Vector3(1.2, 0.55, rail_z), Vector3(9.4, 0.06, 0.1))

	# Table.
	var table := Node3D.new()
	table.position = table_position
	add_child(table)
	table_node = table

	_box(table, wood, Vector3(0, table_height, 0), Vector3(1.35, 0.09, 0.9))

	for sx in [-1, 1]:
		for sz in [-1, 1]:
			_cylinder(table, wood_dark, Vector3(sx * 0.55, table_height / 2.0, sz * 0.33), 0.045, 0.055, table_height)

	# Chair.
	var chair := Node3D.new()
	chair.position = Vector3(-0.7, 0, 0.9)
	chair.rotation.y = 0.6
	add_child(chair)

	_box(chair, wood, Vector3(0, 0.5, 0), Vector3(0.6, 0.07, 0.6))
	_box(chair, wood, Vector3(0, 0.85, -0.28), Vector3(0.6, 0.7, 0.06))

	for sx in [-1, 1]:
		for sz in [-1, 1]:
			_cylinder(chair, wood_dark, Vector3(sx * 0.25, 0.25, sz * 0.25), 0.03, 0.035, 0.5)

	# Plant.
	var pot := MeshInstance3D.new()
	var pot_mesh := CylinderMesh.new()
	pot_mesh.top_radius = 0.26
	pot_mesh.bottom_radius = 0.18
	pot_mesh.height = 0.42
	pot.mesh = pot_mesh
	pot.position = Vector3(-2.4, 0.21, 0.9)
	pot.material_override = Gfx.standard(Color(0.6, 0.32, 0.2), 0.9)
	add_child(pot)

	for i in 7:
		var leaf_mesh := _sphere(self, leaf, Vector3(-2.4 + sin(i * 1.7) * 0.14, 0.62 + (i % 4) * 0.14, 0.9 + cos(i * 1.3) * 0.12), Vector3(0.06, 0.28, 0.05))
		leaf_mesh.rotation.z = (i - 3) * 0.22

	# Flowers by the railing.
	for i in 5:
		var flower := Node3D.new()
		flower.position = Vector3(3.2 + i * 0.35, 0, -2.4)
		add_child(flower)

		_cylinder(flower, leaf, Vector3(0, 0.18, 0), 0.02, 0.025, 0.36)
		_sphere(flower, Gfx.standard(Color(0.9, 0.5, 0.6) if i % 2 == 0 else Color(0.95, 0.8, 0.35), 0.6), Vector3(0, 0.38, 0), Vector3(0.06, 0.06, 0.06))

	# Clouds.
	var cloud_spots := [
		Vector3(-6, 5.2, -12),
		Vector3(-1, 6.0, -14),
		Vector3(5, 4.6, -13),
		Vector3(8, 6.4, -15)
	]

	for spot in cloud_spots:
		for i in 4:
			_sphere(
				self,
				cloud,
				spot + Vector3((i - 1.5) * 0.9, (i % 2) * 0.25, 0),
				Vector3(0.9 - absf(i - 1.5) * 0.2, 0.42, 0.5)
			)
