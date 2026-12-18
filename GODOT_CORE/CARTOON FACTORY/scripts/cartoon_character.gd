extends Node3D

# =====================================================
# CARTOON CHARACTER "MIKO"
# White round head, blue hat, red bow tie, green body,
# white gloves. Expressive face and gesture controller:
# walk, wave, reach, hammer raise/swing.
# =====================================================

const Gfx = preload("res://scripts/gfx.gd")

var state := {
	"walk": 0.0,
	"wave": 0.0,
	"reach": 0.0,
	"hammer_raise": 0.0,
	"hammer_swing": 0.0,
	"look_x": 0.0,
	"look_y": 0.0,
	"bounce": 0.0
}

const EXPRESSIONS := {
	"neutral": { "mouth": "flat", "brow": 0.0, "lift": 0.0, "eye": 1.0 },
	"happy": { "mouth": "smile", "brow": -0.1, "lift": 0.02, "eye": 0.95 },
	"excited": { "mouth": "grin", "brow": -0.15, "lift": 0.06, "eye": 1.15 },
	"shocked": { "mouth": "o", "brow": 0.0, "lift": 0.09, "eye": 1.15 },
	"angry": { "mouth": "frown", "brow": -0.5, "lift": -0.02, "eye": 1.0 },
	"sad": { "mouth": "frown", "brow": 0.35, "lift": -0.03, "eye": 1.0 },
	"confused": { "mouth": "flat", "brow": 0.3, "lift": 0.02, "eye": 1.05 }
}

var hammer: Node3D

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

var _white := Gfx.standard(Color(0.97, 0.95, 0.9), 0.55)
var _green := Gfx.standard(Color(0.16, 0.52, 0.32), 0.6)
var _green_dark := Gfx.standard(Color(0.1, 0.38, 0.24), 0.6)
var _red := Gfx.standard(Color(0.78, 0.16, 0.16), 0.6)
var _blue := Gfx.standard(Color(0.16, 0.32, 0.6), 0.65)
var _black := Gfx.standard(Color(0.08, 0.07, 0.09), 0.5)
var _brown := Gfx.standard(Color(0.35, 0.22, 0.12), 0.7)
var _steel := StandardMaterial3D.new()

var _eye_white := Gfx.flat(Color(1, 1, 1))
var _face_ink := Gfx.flat(Color(0.05, 0.04, 0.05))
var _brow_flat := Gfx.flat(Color(0.25, 0.15, 0.08))

func _ready() -> void:
	_steel.albedo_color = Color(0.6, 0.62, 0.66)
	_steel.metallic = 0.7
	_steel.roughness = 0.35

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

func _box(parent: Node3D, mat: Material, pos: Vector3, size: Vector3) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size

	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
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
	_hips.position = Vector3(0, 0.78, 0)
	add_child(_hips)

	# Torso.
	_sphere(_hips, _green, Vector3(0, 0.36, 0), Vector3(0.36, 0.44, 0.3))
	_sphere(_hips, _green_dark, Vector3(0, 0.12, 0.03), Vector3(0.3, 0.24, 0.26))

	# Bow tie.
	for side in [-1, 1]:
		var wing := _sphere(_hips, _red, Vector3(side * 0.09, 0.62, 0.27), Vector3(0.1, 0.07, 0.035))
		wing.rotation.z = side * 0.2
	_sphere(_hips, _red, Vector3(0, 0.62, 0.29), Vector3(0.035, 0.045, 0.03))

	# Head.
	_head = _joint(_hips, Vector3(0, 0.74, 0))

	var neck := MeshInstance3D.new()
	var neck_mesh := CylinderMesh.new()
	neck_mesh.top_radius = 0.06
	neck_mesh.bottom_radius = 0.07
	neck_mesh.height = 0.14
	neck.mesh = neck_mesh
	neck.position.y = 0.02
	neck.material_override = _green
	_head.add_child(neck)

	_sphere(_head, _white, Vector3(0, 0.36, 0), Vector3(0.5, 0.48, 0.46))

	# Hat.
	var hat := MeshInstance3D.new()
	var hat_mesh := CylinderMesh.new()
	hat_mesh.top_radius = 0.2
	hat_mesh.bottom_radius = 0.24
	hat_mesh.height = 0.24
	hat.mesh = hat_mesh
	hat.position = Vector3(0.03, 0.86, -0.02)
	hat.rotation.z = -0.08
	hat.material_override = _blue
	_head.add_child(hat)

	var hat_brim := MeshInstance3D.new()
	var brim_mesh := CylinderMesh.new()
	brim_mesh.top_radius = 0.3
	brim_mesh.bottom_radius = 0.3
	brim_mesh.height = 0.035
	hat_brim.mesh = brim_mesh
	hat_brim.position = Vector3(0.03, 0.74, -0.02)
	hat_brim.rotation.z = -0.08
	hat_brim.material_override = _blue
	_head.add_child(hat_brim)

	var hat_band := MeshInstance3D.new()
	var band_mesh := CylinderMesh.new()
	band_mesh.top_radius = 0.215
	band_mesh.bottom_radius = 0.245
	band_mesh.height = 0.06
	hat_band.mesh = band_mesh
	hat_band.position = Vector3(0.03, 0.77, -0.02)
	hat_band.rotation.z = -0.08
	hat_band.material_override = Gfx.standard(Color(0.85, 0.7, 0.2), 0.5)
	_head.add_child(hat_band)

	# Eyes (thin dark rim defines the eye against the white head).
	for side in [-1, 1]:
		_sphere(_head, _face_ink, Vector3(side * 0.16, 0.42, 0.432), Vector3(0.136, 0.161, 0.07))
		var eye := _sphere(_head, _eye_white, Vector3(side * 0.16, 0.42, 0.446), Vector3(0.13, 0.155, 0.08))
		var pupil := _sphere(_head, _face_ink, Vector3(side * 0.16, 0.41, 0.508), Vector3(0.06, 0.072, 0.035))
		_eyes.append({ "eye": eye, "pupil": pupil })

	# Brows.
	for side in [-1, 1]:
		var brow := _box(_head, _brow_flat, Vector3(side * 0.17, 0.6, 0.41), Vector3(0.2, 0.035, 0.04))
		_brows.append({ "node": brow, "side": side })

	# Nose.
	_sphere(_head, Gfx.standard(Color(0.9, 0.6, 0.5), 0.5), Vector3(0, 0.3, 0.455), Vector3(0.045, 0.04, 0.04))

	# Mouth shapes.
	var mouth_root := _joint(_head, Vector3(0, 0.17, 0.44))

	_mouths["smile"] = _mouth(mouth_root, Gfx.mouth_arc(0.13, PI * 0.55, 0.02))
	_mouths["frown"] = _mouth(mouth_root, Gfx.mouth_arc(0.13, PI * 0.55, 0.02))
	_mouths["frown"].rotation.z = PI

	var flat := MeshInstance3D.new()
	var flat_mesh := BoxMesh.new()
	flat_mesh.size = Vector3(0.18, 0.028, 0.02)
	flat.mesh = flat_mesh
	_mouths["flat"] = _mouth(mouth_root, flat.mesh)

	_mouths["o"] = _sphere(mouth_root, _face_ink, Vector3(0, -0.01, 0), Vector3(0.06, 0.08, 0.025))
	_mouths["grin"] = _sphere(mouth_root, _face_ink, Vector3(0, -0.02, 0), Vector3(0.15, 0.1, 0.025))

	# Arms.
	_arm_l = _joint(_hips, Vector3(-0.3, 0.64, 0))
	_limb(_arm_l, 0.045, 0.34, _green)
	_arm_l_fore = _joint(_arm_l, Vector3(0, -0.34, 0))
	_limb(_arm_l_fore, 0.04, 0.3, _green)
	_sphere(_arm_l_fore, _white, Vector3(0, -0.32, 0), Vector3(0.075, 0.075, 0.075))

	_arm_r = _joint(_hips, Vector3(0.3, 0.64, 0))
	_limb(_arm_r, 0.045, 0.34, _green)
	_arm_r_fore = _joint(_arm_r, Vector3(0, -0.34, 0))
	_limb(_arm_r_fore, 0.04, 0.3, _green)
	_sphere(_arm_r_fore, _white, Vector3(0, -0.32, 0), Vector3(0.075, 0.075, 0.075))

	# Hammer, held in the right hand.
	hammer = Node3D.new()
	hammer.position = Vector3(0, -0.32, 0)
	_arm_r_fore.add_child(hammer)

	var handle := MeshInstance3D.new()
	var handle_mesh := CylinderMesh.new()
	handle_mesh.top_radius = 0.022
	handle_mesh.bottom_radius = 0.022
	handle_mesh.height = 0.38
	handle.mesh = handle_mesh
	handle.position.y = 0.16
	handle.material_override = _brown
	hammer.add_child(handle)

	_box(hammer, _steel, Vector3(0, 0.36, 0), Vector3(0.24, 0.11, 0.11))
	hammer.visible = false

	# Legs.
	_leg_l = _joint(_hips, Vector3(-0.13, 0, 0))
	_limb(_leg_l, 0.05, 0.36, _black)
	_leg_l_shin = _joint(_leg_l, Vector3(0, -0.36, 0))
	_limb(_leg_l_shin, 0.045, 0.34, _black)
	_sphere(_leg_l_shin, _black, Vector3(0, -0.38, 0.08), Vector3(0.11, 0.055, 0.16))

	_leg_r = _joint(_hips, Vector3(0.13, 0, 0))
	_limb(_leg_r, 0.05, 0.36, _black)
	_leg_r_shin = _joint(_leg_r, Vector3(0, -0.36, 0))
	_limb(_leg_r_shin, 0.045, 0.34, _black)
	_sphere(_leg_r_shin, _black, Vector3(0, -0.38, 0.08), Vector3(0.11, 0.055, 0.16))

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
		node.rotation.z = side * -float(preset.brow)
		node.position.y = 0.6 + float(preset.lift)

	_eye_factor = float(preset.eye)

func update(time: float, delta: float) -> void:
	var walk := clampf(state.walk, 0.0, 1.0)

	_walk_phase += delta * 8.0 * walk

	var bob := absf(sin(_walk_phase)) * 0.05 * walk

	_hips.position.y = 0.78 + bob + state.bounce * absf(sin(time * 5.0)) * 0.05
	_hips.rotation.z = sin(_walk_phase) * 0.03 * walk
	_hips.rotation.y = sin(_walk_phase) * 0.05 * walk
	_hips.rotation.x = 0.05 * walk + sin(time * 2.0) * 0.01

	_head.rotation.x = -state.look_y * 0.3 - _hips.rotation.x * 0.6
	_head.rotation.y = state.look_x - _hips.rotation.y * 0.6
	_head.rotation.z = sin(time * 1.8) * 0.015 - _hips.rotation.z * 0.5

	# Legs: thigh swings, knee bends while the leg travels, foot plants.
	var stride := 0.62 * walk
	var swing_l := sin(_walk_phase)
	var swing_r := sin(_walk_phase + PI)

	_leg_l.rotation.x = -swing_l * stride
	_leg_r.rotation.x = -swing_r * stride

	_leg_l_shin.rotation.x = maxf(0.0, -swing_l) * 0.85 * walk + 0.04
	_leg_r_shin.rotation.x = maxf(0.0, -swing_r) * 0.85 * walk + 0.04

	# Arms (counter-swing to the legs, with a soft elbow bend).
	var swing := sin(_walk_phase) * 0.45 * walk

	_arm_l.rotation.x = swing
	_arm_l.rotation.z = -0.14 - state.reach * 1.9
	_arm_l_fore.rotation.z = -state.reach * 0.35
	_arm_l_fore.rotation.x = -0.1 - maxf(0.0, -sin(_walk_phase)) * 0.25 * walk

	_arm_r.rotation.x = -swing - state.hammer_swing * 1.0
	_arm_r.rotation.z = 0.14 + state.hammer_raise * 2.0 - state.hammer_swing * 1.5
	_arm_r_fore.rotation.z = -state.hammer_raise * 0.45 + state.hammer_swing * 0.3
	_arm_r_fore.rotation.x = -0.1 - maxf(0.0, sin(_walk_phase)) * 0.25 * walk

	# Wave: reuse the right arm when no hammer is involved.
	if state.wave > 0.0:
		_arm_r.rotation.z += state.wave * 2.2
		_arm_r_fore.rotation.z += state.wave * (0.3 + sin(time * 11.0) * 0.4)

	# Blink.
	var blink_cycle := fmod(time, 3.4)
	var blink: float = sin(PI * blink_cycle / 0.14) if blink_cycle < 0.14 else 0.0
	var eye_open := _eye_factor * (1.0 - blink * 0.92)

	for entry in _eyes:
		var eye: MeshInstance3D = entry.eye
		var pupil: MeshInstance3D = entry.pupil

		eye.scale = Vector3(0.13, 0.155 * eye_open, 0.08)
		pupil.scale = Vector3(0.058, 0.068 * eye_open, 0.035)
		pupil.position.x = eye.position.x + state.look_x * 0.03
		pupil.position.y = 0.41 + state.look_y * 0.02

func look_at_world(target: Vector3) -> void:
	# Aim the head at a world-space point so the character
	# always focuses on the object it is acting on.
	var local := target - position
	var yaw := rotation.y

	var lx := local.x * cos(yaw) - local.z * sin(yaw)
	var lz := local.x * sin(yaw) + local.z * cos(yaw)
	var ly := local.y - 1.9

	var target_yaw := atan2(lx, lz)
	var distance := Vector2(lx, lz).length()
	var target_pitch := atan2(ly, maxf(0.1, distance))

	state.look_x = clampf(target_yaw, -0.95, 0.95)
	state.look_y = clampf(target_pitch, -0.6, 0.8)
