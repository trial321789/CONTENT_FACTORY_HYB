extends RefCounted

# =====================================================
# CINEMATIC CAMERA DIRECTOR
# Shot list with hard cuts, smooth moves and FOV zooms.
# A shot whose start position differs from the previous
# shot's end position is a CUT - the camera snaps at t0.
# =====================================================

var camera: Camera3D
var shots: Array = []

func _init(cam: Camera3D) -> void:
	camera = cam

func shot(
	t0: float,
	t1: float,
	from_pos: Vector3,
	to_pos: Vector3,
	from_target: Vector3,
	to_target: Vector3,
	fov_from := 0.0,
	fov_to := 0.0
) -> void:
	shots.append({
		"t0": t0,
		"t1": t1,
		"p0": from_pos,
		"p1": to_pos,
		"q0": from_target,
		"q1": to_target,
		"f0": fov_from,
		"f1": fov_to
	})

func update(time: float) -> void:
	if shots.is_empty():
		return

	var active: Dictionary = shots[0]

	for s in shots:
		if time >= s.t0:
			active = s

	var u := clampf((time - active.t0) / maxf(0.001, active.t1 - active.t0), 0.0, 1.0)
	u = u * u * (3.0 - 2.0 * u)

	camera.position = (active.p0 as Vector3).lerp(active.p1, u)

	var target: Vector3 = (active.q0 as Vector3).lerp(active.q1, u)
	camera.look_at(target, Vector3.UP)

	if active.f0 > 0.0:
		camera.fov = lerpf(active.f0, active.f1, u)
