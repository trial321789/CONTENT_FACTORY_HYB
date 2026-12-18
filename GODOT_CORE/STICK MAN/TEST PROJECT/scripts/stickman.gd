extends Node3D

# =====================================================
# STICK MAN CHARACTER
# Classic round-head stick figure with an expressive
# face and procedural gestures: walk, wave, shrug,
# point and laugh.
# =====================================================

const Gfx = preload("res://scripts/gfx.gd")

var state := {
	"walk": 0.0,
	"wave": 0.0,
	"shrug": 0.0,
	"point": 0.0,
	"laugh": 0.0,
	"bounce": 0.0,
	"look_x": 0.0,
	"look_y": 0.0
}

const EXPRESSIONS := {
	"neutral": { "mouth": "flat", "brow_angle": 0.0, "brow_lift": 0.0, "eye": 1.0 },
	"happy": { "mouth": "smile", "brow_angle": -0.1, "brow_lift": 0.03, "eye": 0.95 },
	"surprised": { "mouth": "o", "brow_angle": 0.0, "brow_lift": 0.08, "eye": 1.3 },
	"sad": { "mouth": "frown", "brow_angle": 0.35, "brow_lift": -0.02, "eye": 1.0 },
	"angry": { "mouth": "flat", "brow_angle": -0.55, "brow_lift": -0.03, "eye": 1.0 },
	"laugh": { "mouth": "grin", "brow_angle": -0.2, "brow_lift": 0.05, "eye": 0.35 }
}

var _hips: Node3D
var _head: Node3D
var _eyes: Array = []
var _brows: Array = []
var _mouths := {}
var _arm_l: Node3D
var _arm_l_fore: Node3D
var _arm_r: Node3D
var _arm_r_fore: Node3D
var _leg_l: Node3D
var _leg_l_shin: Node3D
var _leg_r: Node3D
var _leg_r_shin: Node3D
var _expression := ""
var _eye_factor := 1.0
var _walk_phase := 0.0

var _ink := Gfx.standard(Color(0.1, 0.09, 0.11), 0.55)
var _white := Gfx.standard(Color(0.97, 0.95, 0.9), 0.6)
var _black := Gfx.standard(Color(0.03, 0.03, 0.04), 0.45)
var _blue := Gfx.standard(Color(0.2, 0.4, 0.75), 0.75)
var _red := Gfx.standard(Color(0.75, 0.2, 0.18), 0.7)
var _brow := Gfx.standard(Color(0.32, 0.18, 0.1), 0.7)

# Flat, always-readable face materials.
var _eye_white := _flat(Color(1.0, 1.0, 1.0))
var _face_ink := _flat(Color(0.05, 0.04, 0.05))
var _brow_flat := _flat(Color(0.3, 0.17, 0.1))

func _flat(color: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	return mat

func _ready() -> void:
	_build()
	set_expression("neutral")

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

func _joint(parent: Node3D, pos: Vector3) -> Node3D:
	var joint := Node3D.new()
	joint.position = pos
	parent.add_child(joint)
	return joint

func _limb(parent: Node3D, radius: float, length: float, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var capsule := CapsuleMesh.new()
	capsule.radius = radius
	capsule.height = length
	mi.mesh = capsule
	mi.position.y = -length / 2.0
	mi.material_override = mat
	parent.add_child(mi)
	return mi

func _build() -> void:
	_hips = Node3D.new()
	_hips.position = Vector3(0, 1.02, 0)
	add_child(_hips)

	# Torso.
	var torso := MeshInstance3D.new()
	var torso_capsule := CapsuleMesh.new()
	torso_capsule.radius = 0.085
	torso_capsule.height = 0.86
	torso.mesh = torso_capsule
	torso.position.y = 0.43
	torso.material_override = _ink
	_hips.add_child(torso)

	# Overalls with straps.
	var overalls := MeshInstance3D.new()
	var overalls_box := BoxMesh.new()
	overalls_box.size = Vector3(0.34, 0.42, 0.24)
	overalls.mesh = overalls_box
	overalls.position = Vector3(0, 0.2, 0.02)
	overalls.material_override = _blue
	_hips.add_child(overalls)

	for side in [-1, 1]:
		var strap := MeshInstance3D.new()
		var strap_box := BoxMesh.new()
		strap_box.size = Vector3(0.05, 0.52, 0.05)
		strap.mesh = strap_box
		strap.position = Vector3(side * 0.09, 0.6, 0.1)
		strap.rotation.z = side * 0.12
		strap.material_override = _blue
		_hips.add_child(strap)

	# Neck and head.
	_head = _joint(_hips, Vector3(0, 0.94, 0))

	var neck := MeshInstance3D.new()
	var neck_mesh := CylinderMesh.new()
	neck_mesh.top_radius = 0.05
	neck_mesh.bottom_radius = 0.06
	neck_mesh.height = 0.16
	neck.mesh = neck_mesh
	neck.position.y = 0.02
	neck.material_override = _ink
	_head.add_child(neck)

	var head_mesh := _sphere(_head, _white, Vector3(0, 0.42, 0), Vector3(0.46, 0.46, 0.42))

	# Cap.
	var cap := MeshInstance3D.new()
	var cap_mesh := CylinderMesh.new()
	cap_mesh.top_radius = 0.3
	cap_mesh.bottom_radius = 0.42
	cap_mesh.height = 0.2
	cap.mesh = cap_mesh
	cap.position = Vector3(0, 0.86, 0)
	cap.material_override = _red
	_head.add_child(cap)

	var brim := MeshInstance3D.new()
	var brim_mesh := CylinderMesh.new()
	brim_mesh.top_radius = 0.34
	brim_mesh.bottom_radius = 0.34
	brim_mesh.height = 0.03
	brim.mesh = brim_mesh
	brim.position = Vector3(0, 0.8, 0.3)
	brim.scale = Vector3(1.0, 1.0, 0.72)
	brim.material_override = _red
	_head.add_child(brim)

	# Eyes.
	for side in [-1, 1]:
		var eye := _sphere(_head, _eye_white, Vector3(side * 0.15, 0.5, 0.395), Vector3(0.115, 0.14, 0.075))
		var pupil := _sphere(_head, _face_ink, Vector3(side * 0.15, 0.49, 0.457), Vector3(0.055, 0.065, 0.032))
		_eyes.append({ "eye": eye, "pupil": pupil })

	# Brows.
	for side in [-1, 1]:
		var brow := MeshInstance3D.new()
		var brow_box := BoxMesh.new()
		brow_box.size = Vector3(0.2, 0.035, 0.04)
		brow.mesh = brow_box
		brow.position = Vector3(side * 0.17, 0.66, 0.4)
		brow.material_override = _brow_flat
		_head.add_child(brow)
		_brows.append({ "node": brow, "side": side })

	# Mouth shapes.
	var mouth_root := _joint(_head, Vector3(0, 0.21, 0.43))

	_mouths["smile"] = _mouth(mouth_root, Gfx.mouth_arc(0.13, PI * 0.55, 0.02))
	_mouths["frown"] = _mouth(mouth_root, Gfx.mouth_arc(0.13, PI * 0.55, 0.02))
	_mouths["frown"].rotation.z = PI

	var flat := MeshInstance3D.new()
	var flat_box := BoxMesh.new()
	flat_box.size = Vector3(0.18, 0.028, 0.02)
	flat.mesh = flat_box
	_mouths["flat"] = _mouth(mouth_root, flat.mesh)

	var o := _sphere(mouth_root, _black, Vector3(0, -0.01, 0), Vector3(0.055, 0.075, 0.025))
	_mouths["o"] = o

	var grin := _sphere(mouth_root, _black, Vector3(0, -0.02, 0), Vector3(0.15, 0.095, 0.025))
	_mouths["grin"] = grin

	# Arms.
	_arm_l = _joint(_hips, Vector3(-0.26, 0.78, 0))
	_limb(_arm_l, 0.032, 0.42, _ink)
	_arm_l_fore = _joint(_arm_l, Vector3(0, -0.42, 0))
	_limb(_arm_l_fore, 0.03, 0.4, _ink)
	_sphere(_arm_l_fore, _white, Vector3(0, -0.42, 0), Vector3(0.06, 0.06, 0.06))

	_arm_r = _joint(_hips, Vector3(0.26, 0.78, 0))
	_limb(_arm_r, 0.032, 0.42, _ink)
	_arm_r_fore = _joint(_arm_r, Vector3(0, -0.42, 0))
	_limb(_arm_r_fore, 0.03, 0.4, _ink)
	_sphere(_arm_r_fore, _white, Vector3(0, -0.42, 0), Vector3(0.06, 0.06, 0.06))

	# Legs.
	_leg_l = _joint(_hips, Vector3(-0.11, 0.0, 0))
	_limb(_leg_l, 0.036, 0.48, _ink)
	_leg_l_shin = _joint(_leg_l, Vector3(0, -0.48, 0))
	_limb(_leg_l_shin, 0.033, 0.44, _ink)
	_sphere(_leg_l_shin, _black, Vector3(0, -0.46, 0.07), Vector3(0.1, 0.05, 0.14))

	_leg_r = _joint(_hips, Vector3(0.11, 0.0, 0))
	_limb(_leg_r, 0.036, 0.48, _ink)
	_leg_r_shin = _joint(_leg_r, Vector3(0, -0.48, 0))
	_limb(_leg_r_shin, 0.033, 0.44, _ink)
	_sphere(_leg_r_shin, _black, Vector3(0, -0.46, 0.07), Vector3(0.1, 0.05, 0.14))

func _mouth(parent: Node3D, mesh: Mesh) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = _face_ink
	mi.visible = false
	parent.add_child(mi)
	return mi

func set_expression(name: String) -> void:
	if name == _expression:
		return

	_expression = name

	var preset: Dictionary = EXPRESSIONS.get(name, EXPRESSIONS["neutral"])

	for key in _mouths:
		_mouths[key].visible = key == preset.mouth

	for brow in _brows:
		var node: Node3D = brow.node
		var side: int = brow.side
		node.rotation.z = side * -float(preset.brow_angle)
		node.position.y = 0.66 + float(preset.brow_lift)

	_eye_factor = float(preset.eye)

func update(time: float, delta: float) -> void:
	var walk := clampf(state.walk, 0.0, 1.0)

	_walk_phase += delta * 8.0 * walk

	var bob := absf(sin(_walk_phase)) * 0.05 * walk

	_hips.position.y = 1.02 + bob + state.bounce * absf(sin(time * 5.0)) * 0.05
	_hips.rotation.z = sin(_walk_phase) * 0.04 * walk
	_hips.rotation.x = -state.laugh * 0.06

	_head.rotation.x = -state.laugh * 0.25 - state.look_y * 0.25
	_head.rotation.y = state.look_x
	_head.rotation.z = sin(time * 1.8) * 0.015 + state.laugh * 0.1

	# Legs.
	_leg_l.rotation.x = sin(_walk_phase) * 0.55 * walk
	_leg_r.rotation.x = sin(_walk_phase + PI) * 0.55 * walk
	_leg_l_shin.rotation.x = maxf(0.0, -sin(_walk_phase)) * 0.7 * walk
	_leg_r_shin.rotation.x = maxf(0.0, -sin(_walk_phase + PI)) * 0.7 * walk

	# Arms.
	var swing := sin(_walk_phase) * 0.45 * walk

	_arm_l.rotation.x = swing - state.laugh * 0.5
	_arm_l.rotation.z = -0.12 - state.shrug * 0.5
	_arm_l_fore.rotation.z = -state.shrug * 1.3 + state.laugh * 1.1

	_arm_r.rotation.x = -swing - state.point * 1.35 - state.wave * 0.3 - state.laugh * 0.5
	_arm_r.rotation.z = 0.12 + state.wave * 2.3 + state.shrug * 0.5
	_arm_r_fore.rotation.z = state.wave * (0.3 + sin(time * 11.0) * 0.45) + state.shrug * 1.3 - state.laugh * 1.1

	# Blink.
	var blink_cycle := fmod(time, 3.4)
	var blink: float = sin(PI * blink_cycle / 0.14) if blink_cycle < 0.14 else 0.0
	var eye_open := _eye_factor * (1.0 - blink * 0.92)

	for entry in _eyes:
		var eye: MeshInstance3D = entry.eye
		var pupil: MeshInstance3D = entry.pupil

		eye.scale = Vector3(0.115, 0.14 * eye_open, 0.075)
		pupil.scale = Vector3(0.05, 0.06 * eye_open, 0.032)
		pupil.position.x = eye.position.x + state.look_x * 0.03
		pupil.position.y = 0.49 + state.look_y * 0.02
