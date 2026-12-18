extends Node3D

# =====================================================
# PIGGY BANK
# Secondary character: pink piggy bank with ears, snout,
# tail, coin slot and an expressive face.
# States: hop, look, shocked, happy, wobble.
# =====================================================

const Gfx = preload("res://scripts/gfx.gd")

var state := {
	"hop": 0.0,
	"look_x": 0.0,
	"look_y": 0.0,
	"shocked": 0.0,
	"happy": 0.0,
	"wobble": 0.0,
	"spit": 0.0
}

var _body: Node3D
var _face: Node3D
var _eyes: Array = []
var _brows: Array = []
var _mouths := {}

var _pink := Gfx.standard(Color(0.93, 0.55, 0.62), 0.55)
var _pink_dark := Gfx.standard(Color(0.82, 0.42, 0.5), 0.55)
var _hoof := Gfx.standard(Color(0.55, 0.25, 0.33), 0.6)
var _slot := Gfx.standard(Color(0.12, 0.06, 0.08), 0.8)
var _eye_white := Gfx.flat(Color(1, 1, 1))
var _face_ink := Gfx.flat(Color(0.08, 0.03, 0.06))
var _brow_flat := Gfx.flat(Color(0.4, 0.16, 0.24))

func _ready() -> void:
	_build()

func _sphere(parent: Node3D, mat: Material, pos: Vector3, scl: Vector3) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = 1.0
	mesh.height = 2.0
	mesh.radial_segments = 18
	mesh.rings = 9

	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.scale = scl
	parent.add_child(mi)
	return mi

func _build() -> void:
	_body = Node3D.new()
	add_child(_body)

	# Main piggy body.
	_sphere(_body, _pink, Vector3(0, 0.3, 0), Vector3(0.3, 0.27, 0.25))

	# Face bump.
	_face = Node3D.new()
	_face.position = Vector3(0, 0.4, 0.02)
	_body.add_child(_face)

	_sphere(_face, _pink, Vector3(0, 0.02, 0), Vector3(0.21, 0.19, 0.19))

	# Snout.
	var snout := MeshInstance3D.new()
	var snout_mesh := CylinderMesh.new()
	snout_mesh.top_radius = 0.085
	snout_mesh.bottom_radius = 0.095
	snout_mesh.height = 0.09
	snout.mesh = snout_mesh
	snout.rotation.x = PI / 2.0
	snout.position = Vector3(0, -0.03, 0.2)
	snout.material_override = _pink_dark
	_face.add_child(snout)

	for side in [-1, 1]:
		_sphere(_face, _slot, Vector3(side * 0.035, -0.03, 0.248), Vector3(0.018, 0.028, 0.012))

	# Ears.
	for side in [-1, 1]:
		var ear := MeshInstance3D.new()
		var ear_mesh := CylinderMesh.new()
		ear_mesh.top_radius = 0.0
		ear_mesh.bottom_radius = 0.075
		ear_mesh.height = 0.16
		ear.mesh = ear_mesh
		ear.position = Vector3(side * 0.13, 0.19, 0.02)
		ear.rotation.z = side * -0.35
		ear.material_override = _pink_dark
		_face.add_child(ear)

	# Eyes.
	for side in [-1, 1]:
		var eye := _sphere(_face, _eye_white, Vector3(side * 0.09, 0.06, 0.16), Vector3(0.05, 0.06, 0.04))
		var pupil := _sphere(_face, _face_ink, Vector3(side * 0.09, 0.05, 0.195), Vector3(0.024, 0.03, 0.018))
		_eyes.append({ "eye": eye, "pupil": pupil })

	# Brows.
	for side in [-1, 1]:
		var brow := MeshInstance3D.new()
		var brow_mesh := BoxMesh.new()
		brow_mesh.size = Vector3(0.08, 0.018, 0.02)
		brow.mesh = brow_mesh
		brow.position = Vector3(side * 0.09, 0.135, 0.17)
		brow.material_override = _brow_flat
		_face.add_child(brow)
		_brows.append({ "node": brow, "side": side })

	# Mouths.
	var mouth := Node3D.new()
	mouth.position = Vector3(0, -0.11, 0.19)
	_face.add_child(mouth)

	_mouths["smile"] = _mouth(mouth, Gfx.mouth_arc(0.06, PI * 0.5, 0.012))
	_mouths["o"] = _sphere(mouth, _face_ink, Vector3.ZERO, Vector3(0.035, 0.045, 0.015))

	var flat := MeshInstance3D.new()
	var flat_mesh := BoxMesh.new()
	flat_mesh.size = Vector3(0.08, 0.015, 0.012)
	flat.mesh = flat_mesh
	_mouths["flat"] = _mouth(mouth, flat.mesh)

	# Legs.
	for side_x in [-1, 1]:
		for side_z in [-1, 1]:
			var leg := MeshInstance3D.new()
			var leg_mesh := CylinderMesh.new()
			leg_mesh.top_radius = 0.05
			leg_mesh.bottom_radius = 0.055
			leg_mesh.height = 0.16
			leg.mesh = leg_mesh
			leg.position = Vector3(side_x * 0.15, 0.08, side_z * 0.12)
			leg.material_override = _hoof
			_body.add_child(leg)

	# Tail.
	var tail := MeshInstance3D.new()
	var tail_mesh := TorusMesh.new()
	tail_mesh.inner_radius = 0.035
	tail_mesh.outer_radius = 0.07
	tail_mesh.rings = 10
	tail_mesh.ring_segments = 6
	tail.mesh = tail_mesh
	tail.position = Vector3(-0.28, 0.36, 0)
	tail.rotation.y = PI / 2.0
	tail.material_override = _pink_dark
	_body.add_child(tail)

	# Coin slot.
	var slot := MeshInstance3D.new()
	var slot_mesh := BoxMesh.new()
	slot_mesh.size = Vector3(0.16, 0.012, 0.035)
	slot.mesh = slot_mesh
	slot.position = Vector3(0, 0.565, 0)
	slot.material_override = _slot
	_body.add_child(slot)

func _mouth(parent: Node3D, mesh: Mesh) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = _face_ink
	mi.visible = false
	parent.add_child(mi)
	return mi

func update(time: float, delta: float) -> void:
	var hop: float = state.hop

	_body.position.y = absf(sin(time * 6.0)) * 0.18 * hop
	_body.rotation.z = sin(time * 9.0) * 0.12 * state.wobble
	_body.rotation.x = sin(time * 7.0 + 1.0) * 0.06 * state.wobble

	var happy_bounce: float = absf(sin(time * 7.0)) * 0.06 * state.happy

	_body.position.y += happy_bounce

	_face.rotation.y = state.look_x
	_face.rotation.x = -state.look_y * 0.4 + state.spit * -0.25

	var mouth := "flat"

	if state.shocked > 0.5:
		mouth = "o"
	elif state.happy > 0.5:
		mouth = "smile"

	for key in _mouths:
		_mouths[key].visible = key == mouth

	var eye_open: float = 1.0 + state.shocked * 0.4

	for entry in _eyes:
		var eye: MeshInstance3D = entry.eye
		var pupil: MeshInstance3D = entry.pupil

		eye.scale = Vector3(0.05, 0.06 * eye_open, 0.04)
		pupil.scale = Vector3(0.024, 0.03 * eye_open, 0.018)
		pupil.position.x = eye.position.x + state.look_x * 0.02
		pupil.position.y = 0.05 + state.look_y * 0.015

	for brow in _brows:
		var node: Node3D = brow.node
		var side: int = brow.side
		node.position.y = 0.135 + state.shocked * 0.05
		node.rotation.z = side * (state.shocked * -0.2 + state.happy * 0.15)
