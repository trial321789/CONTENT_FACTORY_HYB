extends Node3D

# =====================================================
# THE LITTLE STAR
# 60-second storybook film in six scenes, rendered with
# Godot's Movie Maker at a fixed 30 FPS.
#
#   0 -  7  Magical intro: night sky, title
#   7 - 17  The fox walks through the moonlit forest
#  17 - 27  Discovery of the golden book
#  27 - 38  The magical transformation
#  38 - 50  The little star descends
#  50 - 60  Happy ending
# =====================================================

const Fox = preload("res://scripts/fox.gd")
const Forest = preload("res://scripts/forest.gd")
const Book = preload("res://scripts/book.gd")
const Star = preload("res://scripts/star.gd")
const Subtitles = preload("res://scripts/subtitles.gd")
const CameraDirector = preload("res://scripts/camera_director.gd")

var time := 0.0

var fox: Fox
var forest: Forest
var book: Book
var star: Star
var subtitles: Subtitles
var director: CameraDirector

func _ready() -> void:
	_setup_environment()
	_setup_lights()

	forest = Forest.new()
	add_child(forest)

	book = Book.new()
	book.position = Vector3(0.9, 0, -0.5)
	book.rotation.y = -0.6
	add_child(book)

	fox = Fox.new()
	fox.scale = Vector3.ONE * 0.95
	fox.position = forest.path_curve.sample_baked(1.0)
	fox.state.travel = 1.0
	add_child(fox)

	star = Star.new()
	star.position = Vector3(0.9, 0.4, -0.4)
	star.scale = Vector3.ONE * 0.001
	add_child(star)

	var camera := Camera3D.new()
	camera.fov = 50.0
	camera.current = true
	add_child(camera)

	director = CameraDirector.new(camera)
	_setup_shots()

	subtitles = Subtitles.new()
	subtitles.cues = [
		{ "at": 1.0, "until": 5.8, "style": "title", "text": "THE LITTLE STAR" },
		{ "at": 2.4, "until": 6.4, "style": "kicker", "text": "A MAGICAL NIGHT-TIME ADVENTURE" },
		{ "at": 8.0, "until": 12.4, "style": "caption", "text": "In a moonlit forest, a little fox follows the fireflies." },
		{ "at": 13.2, "until": 16.8, "style": "caption", "text": "Something glimmers beneath the old tree…" },
		{ "at": 17.6, "until": 22.2, "style": "caption", "text": "Half-hidden in the grass lies a tiny golden book." },
		{ "at": 22.8, "until": 26.8, "style": "caption", "text": "The moment the fox touches it, the pages begin to glow." },
		{ "at": 28.0, "until": 32.2, "style": "caption", "text": "Golden light spills out of the pages…" },
		{ "at": 32.6, "until": 37.6, "style": "caption", "text": "…and the whole forest wakes up to watch." },
		{ "at": 39.2, "until": 44.0, "style": "caption", "text": "High above, a little star wakes up…" },
		{ "at": 44.6, "until": 49.6, "style": "caption", "text": "…and slowly drifts down to the fox." },
		{ "at": 53.2, "until": 58.2, "style": "quote", "text": "Every little light can make a big difference." }
	]
	add_child(subtitles)

func _setup_environment() -> void:
	var world := WorldEnvironment.new()
	var env := Environment.new()

	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ShaderMaterial.new()
	sky_mat.shader = preload("res://shaders/night_sky.gdshader")
	sky.sky_material = sky_mat
	env.sky = sky

	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.95

	env.tonemap_mode = Environment.TONE_MAPPER_ACES

	env.glow_enabled = true
	env.glow_intensity = 0.6
	env.glow_bloom = 0.05
	env.glow_hdr_threshold = 1.0

	env.fog_enabled = true
	env.fog_light_color = Color(0.05, 0.08, 0.15)
	env.fog_density = 0.022

	env.adjustment_enabled = true
	env.adjustment_contrast = 1.06
	env.adjustment_saturation = 1.12

	world.environment = env
	add_child(world)

func _setup_lights() -> void:
	var moon := DirectionalLight3D.new()
	moon.rotation_degrees = Vector3(-52, -38, 0)
	moon.light_color = Color(0.65, 0.75, 1.0)
	moon.light_energy = 1.7
	moon.shadow_enabled = true
	moon.directional_shadow_max_distance = 28.0
	add_child(moon)

	var warm := OmniLight3D.new()
	warm.position = Vector3(3.2, 2.4, 2.8)
	warm.light_color = Color(1.0, 0.66, 0.36)
	warm.light_energy = 4.0
	warm.omni_range = 18.0
	add_child(warm)

func _setup_shots() -> void:
	director.shot(0, 7,
		Vector3(0, 3.2, 9.2), Vector3(-0.6, 2.6, 8.2),
		Vector3(0, 2.4, -4.0), Vector3(-1.0, 1.2, 0.8))

	director.shot(7, 17,
		Vector3(-0.6, 2.6, 8.2), Vector3(0.2, 1.6, 5.4),
		Vector3(-1.0, 1.2, 0.8), Vector3(-0.5, 0.7, 0.6))

	director.shot(17, 27,
		Vector3(0.2, 1.6, 5.4), Vector3(0.9, 1.6, 4.6),
		Vector3(-0.5, 0.7, 0.6), Vector3(0.8, 0.35, -0.3))

	director.shot(27, 32.5,
		Vector3(0.9, 1.6, 4.6), Vector3(2.0, 1.7, 2.8),
		Vector3(0.8, 0.35, -0.3), Vector3(0.9, 0.55, -0.4))

	director.shot(32.5, 38,
		Vector3(2.0, 1.7, 2.8), Vector3(0.2, 2.2, 4.0),
		Vector3(0.9, 0.55, -0.4), Vector3(0.8, 0.7, -0.4))

	director.shot(38, 43,
		Vector3(0.2, 2.2, 4.0), Vector3(0.6, 1.8, 5.2),
		Vector3(0.8, 0.7, -0.4), Vector3(0.4, 2.4, -1.2))

	director.shot(43, 50,
		Vector3(0.6, 1.8, 5.2), Vector3(0.5, 1.6, 4.8),
		Vector3(0.4, 2.4, -1.2), Vector3(0.45, 1.0, -0.1))

	director.shot(50, 60,
		Vector3(0.5, 1.6, 4.8), Vector3(0.2, 2.6, 8.2),
		Vector3(0.45, 1.0, -0.1), Vector3(0.4, 1.0, -0.4))

func _process(delta: float) -> void:
	time += delta

	_update_story()

	forest.update(time)
	fox.update(time)
	book.update(time)
	star.spin(time)
	subtitles.update(time)
	director.update(time)

func _kf(t: float, keys: Array) -> float:
	if t <= keys[0][0]:
		return keys[0][1]

	for i in range(1, keys.size()):
		if t <= keys[i][0]:
			var a: Array = keys[i - 1]
			var b: Array = keys[i]
			var u: float = (t - a[0]) / maxf(0.0001, b[0] - a[0])
			u = u * u * (3.0 - 2.0 * u)
			return lerpf(a[1], b[1], u)

	return keys[keys.size() - 1][1]

func _update_story() -> void:
	var path_len := forest.path_curve.get_baked_length()

	var travel := _kf(time, [
		[7.0, 1.0], [13.8, 3.4], [17.4, 3.4], [20.4, path_len]
	])
	fox.state.travel = travel

	var pos := forest.path_curve.sample_baked(clampf(travel, 0.0, path_len))

	fox.position.x = pos.x
	fox.position.z = pos.z
	fox.position.y = _kf(time, [
		[31.3, 0.0], [31.7, 0.18], [32.1, 0.0], [32.5, 0.1], [32.9, 0.0]
	])

	var ahead := forest.path_curve.sample_baked(clampf(travel + 0.2, 0.0, path_len))
	var behind := forest.path_curve.sample_baked(clampf(travel - 0.2, 0.0, path_len))
	var dir := ahead - behind

	if dir.length() > 0.001:
		var path_yaw := atan2(-dir.z, dir.x)
		var book_yaw := atan2(
			-(book.position.z - fox.position.z),
			book.position.x - fox.position.x
		)
		var face := _kf(time, [[17.4, 0.0], [18.6, 1.0]])
		fox.rotation.y = lerp_angle(path_yaw, book_yaw, face)

	fox.state.walk = _kf(time, [
		[7.0, 0.0], [7.6, 1.0], [13.6, 1.0], [14.4, 0.0],
		[17.4, 0.0], [18.0, 0.8], [20.2, 0.8], [20.9, 0.0]
	])
	fox.state.sit = _kf(time, [[50.0, 0.0], [51.8, 1.0]])
	fox.state.look_yaw = _kf(time, [[15.0, 0.0], [15.8, 0.4], [17.2, 0.4], [17.8, 0.0]])
	fox.state.look_pitch = _kf(time, [
		[21.0, 0.0], [22.0, -0.4], [23.0, 0.0],
		[39.4, 0.0], [40.6, 0.95], [44.0, 0.95], [45.5, 0.55],
		[50.5, 0.55], [52.0, 0.3]
	])
	fox.state.happy = _kf(time, [[0.0, 0.0], [31.0, 0.0], [32.4, 1.0]])
	fox.state.surprised = _kf(time, [
		[0.0, 0.0],
		[25.0, 0.0], [25.3, 1.0], [26.3, 1.0], [27.0, 0.0],
		[28.2, 0.0], [28.5, 1.0], [30.0, 0.0],
		[39.4, 0.0], [39.7, 1.0], [43.5, 1.0], [44.3, 0.0]
	])

	book.state.glow = _kf(time, [[23.0, 0.0], [25.5, 1.0]])
	book.state.open = _kf(time, [[27.5, 0.0], [29.8, 1.0]])
	book.state.magic = _kf(time, [[28.3, 0.0], [31.0, 1.0]])

	forest.state.magic = _kf(time, [[28.8, 0.0], [35.0, 1.0]])
	forest.state.gather = _kf(time, [[28.8, 0.0], [35.0, 1.0]])
	forest.state.gather_target = Vector3(0.9, 0.7, -0.5).lerp(
		Vector3(0.3, 2.0, -0.2),
		clampf((time - 40.0) / 4.0, 0.0, 1.0)
	)

	var star_scale := _kf(time, [
		[0.0, 0.001], [33.5, 0.001], [34.0, 0.12], [37.0, 0.2],
		[38.0, 0.5], [38.7, 0.85], [40.0, 1.0]
	])
	star.scale = Vector3.ONE * star_scale

	star.position = Vector3(
		_kf(time, [[33.5, 0.9], [38.0, 0.9], [40.0, 0.4], [46.5, 0.3], [50.0, 0.3], [53.0, 0.28]]),
		_kf(time, [[33.5, 0.4], [37.0, 1.6], [38.5, 4.6], [40.0, 4.6], [46.5, 2.0], [47.0, 2.0], [50.0, 1.95], [53.0, 1.6]]),
		_kf(time, [[33.5, -0.4], [38.0, -1.5], [40.0, -2.5], [46.5, -0.3], [53.0, -0.1]])
	)

	star.set_glow(_kf(time, [[33.5, 0.15], [38.0, 0.5], [42.0, 0.8], [46.5, 1.0]]))
