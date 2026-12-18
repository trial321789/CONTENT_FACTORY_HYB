extends Node3D

# =====================================================
# FOX CHARACTER RIG
# Stylized fox built from primitives with a procedural
# animation controller: walk, idle, sit, look, blink,
# ears, tail, happy and surprised reactions.
# Driven by state + time, so Movie Maker renders are
# deterministic.
# =====================================================

var state := {
	"travel": 0.0,
	"walk": 0.0,
	"sit": 0.0,
	"look_yaw": 0.0,
	"look_pitch": 0.0,
	"happy": 0.0,
	"surprised": 0.0
}

var _body: Node3D
var _head: Node3D
var _tail: Node3D
var _legs: Array = []
var _ears: Array = []
var _eyes: Array = []

func _ready() -> void:
	_build()

func _mat(color: Color, rough := 0.7) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	m.rim_enabled = true
	m.rim = 0.35
	m.rim_tint = 0.4
	return m

func _sphere(parent: Node3D, mat: Material, pos: Vector3, scl: Vector3) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = 1.0
	mesh.height = 2.0
	mesh.radial_segments = 20
	mesh.rings = 10

	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.scale = scl
	parent.add_child(mi)
	return mi

func _build() -> void:
	var orange := _mat(Color(0.88, 0.5, 0.22))
	var cream := _mat(Color(1.0, 0.89, 0.75))
	var dark := _mat(Color(0.16, 0.1, 0.08))
	var eye_mat := _mat(Color(0.05, 0.04, 0.05), 0.2)
	var white := _mat(Color.WHITE, 0.4)

	_body = Node3D.new()
	_body.position = Vector3(0, 0.62, 0)
	add_child(_body)

	_sphere(_body, orange, Vector3.ZERO, Vector3(0.52, 0.44, 0.38))
	_sphere(_body, cream, Vector3(0.1, -0.08, 0.24), Vector3(0.27, 0.3, 0.14))

	# Head.
	_head = Node3D.new()
	_head.position = Vector3(0.34, 0.42, 0.02)
	_body.add_child(_head)

	_sphere(_head, orange, Vector3(0.06, 0.14, 0), Vector3(0.36, 0.33, 0.31))
	_sphere(_head, orange, Vector3(0.08, 0.3, 0.04), Vector3(0.26, 0.16, 0.22))
	_sphere(_head, cream, Vector3(0.3, 0.02, 0.16), Vector3(0.19, 0.13, 0.14))
	_sphere(_head, dark, Vector3(0.46, 0.04, 0.25), Vector3(0.06, 0.05, 0.05))

	# Eyes.
	for side in [-1, 1]:
		var base := Vector3(0.05, 0.062, 0.035)
		var eye := _sphere(_head, eye_mat, Vector3(0.26 + side * 0.12, 0.18, 0.24), base)
		_eyes.append({"node": eye, "base": base})
		_sphere(_head, white, Vector3(0.265 + side * 0.12, 0.195, 0.272), Vector3(0.014, 0.014, 0.014))

	# Ears.
	for side in [-1, 1]:
		var ear := Node3D.new()
		ear.position = Vector3(0.1 + side * 0.2, 0.4, -0.02)
		_head.add_child(ear)

		var cone := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.0
		cm.bottom_radius = 0.115
		cm.height = 0.34
		cone.mesh = cm
		cone.material_override = orange
		cone.position.y = 0.15
		cone.rotation.z = side * -0.2
		ear.add_child(cone)

		_ears.append({"node": ear, "side": side})

	# Tail.
	_tail = Node3D.new()
	_tail.position = Vector3(-0.46, 0.12, -0.08)
	_body.add_child(_tail)

	var tail := _sphere(_tail, orange, Vector3(-0.32, 0.16, 0), Vector3(0.4, 0.2, 0.22))
	tail.rotation.z = -0.5
	_sphere(_tail, cream, Vector3(-0.6, 0.3, 0.02), Vector3(0.16, 0.11, 0.12))

	# Legs.
	var defs := [
		{"pos": Vector3(0.3, -0.28, 0.18), "front": true, "side": 1},
		{"pos": Vector3(0.3, -0.28, -0.18), "front": true, "side": -1},
		{"pos": Vector3(-0.3, -0.28, 0.18), "front": false, "side": 1},
		{"pos": Vector3(-0.3, -0.28, -0.18), "front": false, "side": -1}
	]

	for def in defs:
		var pivot := Node3D.new()
		pivot.position = def.pos
		_body.add_child(pivot)

		var upper := MeshInstance3D.new()
		var capsule := CapsuleMesh.new()
		capsule.radius = 0.075
		capsule.height = 0.36
		upper.mesh = capsule
		upper.material_override = orange
		upper.position.y = -0.16
		pivot.add_child(upper)

		_sphere(pivot, cream, Vector3(0.04, -0.36, 0.02), Vector3(0.11, 0.08, 0.12))

		_legs.append({"node": pivot, "front": def.front, "side": def.side})

func update(time: float) -> void:
	var walk := clampf(state.walk, 0.0, 1.0)
	var phase: float = state.travel * 9.5

	var bob := absf(sin(phase)) * 0.05 * walk
	var breath := sin(time * 1.7) * 0.012

	_body.position.y = 0.62 + bob - state.sit * 0.12 + state.happy * absf(sin(time * 5.0)) * 0.03
	_body.rotation.x = -state.sit * 0.32 + state.surprised * 0.12
	_body.rotation.z = sin(time * 2.1) * 0.015 + state.happy * sin(time * 5.0) * 0.03
	_body.scale = Vector3.ONE * (1.0 + breath + state.surprised * 0.03)

	_head.rotation.y = state.look_yaw
	_head.rotation.x = -state.look_pitch + sin(phase * 2.0) * 0.02 * walk
	_head.rotation.z = state.happy * sin(time * 5.0) * 0.08

	for leg in _legs:
		var front: bool = leg.front
		var side: int = leg.side
		var node: Node3D = leg.node

		var swing := sin(phase + (0.0 if front else PI) + (0.0 if side > 0 else PI)) * 0.55 * walk
		var idle := sin(time * 1.6 + side) * 0.02

		node.rotation.x = swing + idle

		if not front:
			node.rotation.x += state.sit * 0.5
			node.scale.y = 1.0 - state.sit * 0.35
		else:
			node.rotation.x -= state.sit * 0.35

	var wag_speed: float = 3.0 + state.happy * 6.0

	_tail.rotation.y = sin(time * wag_speed) * (0.14 + state.happy * 0.3)
	_tail.rotation.z = -0.1 + sin(time * wag_speed * 0.5) * 0.05 + state.surprised * 0.25

	for ear in _ears:
		var side: int = ear.side
		var node: Node3D = ear.node

		node.rotation.z = side * -0.08 + sin(time * 2.4 + side) * 0.05 + state.surprised * side * -0.25 + state.happy * side * 0.06

		node.rotation.x = -state.surprised * 0.2

	# Blink.
	var blink_cycle := fmod(time, 3.6)
	var blink: float = sin(PI * blink_cycle / 0.16) if blink_cycle < 0.16 else 0.0
	var eye_scale: float = (1.0 - blink * 0.9) * (1.0 + state.surprised * 0.35)

	for eye in _eyes:
		var node: MeshInstance3D = eye.node
		var base: Vector3 = eye.base
		node.scale = Vector3(base.x, base.y * eye_scale, base.z)
