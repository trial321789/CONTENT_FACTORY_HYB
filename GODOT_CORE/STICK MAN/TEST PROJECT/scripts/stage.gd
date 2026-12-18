extends Node3D

# =====================================================
# STICK MAN TEST STAGE
# A small warm studio set: floor, backdrop, rug, crate,
# plant and a hanging lamp.
# =====================================================

const Gfx = preload("res://scripts/gfx.gd")

func _ready() -> void:
	_build()

func _build() -> void:
	var floor_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(20, 20)
	floor_mesh.mesh = plane
	floor_mesh.material_override = Gfx.standard(Color(0.63, 0.53, 0.4), 1.0)
	add_child(floor_mesh)

	var wall := MeshInstance3D.new()
	var wall_box := BoxMesh.new()
	wall_box.size = Vector3(18, 9, 0.2)
	wall.mesh = wall_box
	wall.position = Vector3(0, 4.5, -3.0)
	wall.material_override = Gfx.standard(Color(0.09, 0.16, 0.2), 1.0)
	add_child(wall)

	var stripe := MeshInstance3D.new()
	var stripe_box := BoxMesh.new()
	stripe_box.size = Vector3(18, 0.3, 0.05)
	stripe.mesh = stripe_box
	stripe.position = Vector3(0, 2.4, -2.88)
	stripe.material_override = Gfx.standard(Color(0.55, 0.33, 0.16), 0.9)
	add_child(stripe)

	var rug := MeshInstance3D.new()
	var rug_mesh := CylinderMesh.new()
	rug_mesh.top_radius = 1.7
	rug_mesh.bottom_radius = 1.7
	rug_mesh.height = 0.02
	rug.mesh = rug_mesh
	rug.position = Vector3(0, 0.011, 0.6)
	rug.scale = Vector3(1, 1, 0.72)
	rug.material_override = Gfx.standard(Color(0.33, 0.12, 0.12), 1.0)
	add_child(rug)

	var crate := MeshInstance3D.new()
	var crate_mesh := BoxMesh.new()
	crate_mesh.size = Vector3(0.75, 0.75, 0.75)
	crate.mesh = crate_mesh
	crate.position = Vector3(1.9, 0.375, -0.9)
	crate.rotation.y = 0.4
	crate.material_override = Gfx.standard(Color(0.45, 0.29, 0.15), 0.9)
	add_child(crate)

	var pot := MeshInstance3D.new()
	var pot_mesh := CylinderMesh.new()
	pot_mesh.top_radius = 0.22
	pot_mesh.bottom_radius = 0.16
	pot_mesh.height = 0.36
	pot.mesh = pot_mesh
	pot.position = Vector3(-1.9, 0.18, -0.95)
	pot.material_override = Gfx.standard(Color(0.6, 0.32, 0.2), 0.9)
	add_child(pot)

	var leaf_mat := Gfx.standard(Color(0.18, 0.38, 0.24), 0.9)

	for i in 5:
		var leaf := MeshInstance3D.new()
		var leaf_mesh := SphereMesh.new()
		leaf_mesh.radius = 1.0
		leaf_mesh.height = 2.0
		leaf.mesh = leaf_mesh
		leaf.scale = Vector3(0.07, 0.3, 0.05)
		leaf.position = Vector3(
			-1.9 + sin(i * 1.3) * 0.12,
			0.6 + (i % 3) * 0.12,
			-0.95 + cos(i * 1.7) * 0.1
		)
		leaf.rotation.z = (i - 2) * 0.25
		leaf.material_override = leaf_mat
		add_child(leaf)

	var lamp := MeshInstance3D.new()
	var lamp_mesh := SphereMesh.new()
	lamp_mesh.radius = 0.22
	lamp_mesh.height = 0.44
	lamp.mesh = lamp_mesh
	lamp.position = Vector3(0, 3.9, 0)
	lamp.material_override = Gfx.standard(
		Color(1.0, 0.85, 0.5), 0.4, Color(1.0, 0.8, 0.4), 1.5
	)
	add_child(lamp)

	var cord := MeshInstance3D.new()
	var cord_mesh := CylinderMesh.new()
	cord_mesh.top_radius = 0.01
	cord_mesh.bottom_radius = 0.01
	cord_mesh.height = 2.0
	cord.mesh = cord_mesh
	cord.position = Vector3(0, 5.0, 0)
	cord.material_override = Gfx.standard(Color(0.05, 0.05, 0.05), 0.8)
	add_child(cord)
