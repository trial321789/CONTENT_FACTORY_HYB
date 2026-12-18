extends Node3D

# =====================================================
# THE PIGGY BANK - 30 SECOND CARTOON DEMO
# Production blueprint demo: main character, secondary
# character, props, terrace environment, camera shots,
# subtitles and a full story timeline.
# =====================================================

const Character = preload("res://scripts/cartoon_character.gd")
const Piggy = preload("res://scripts/piggy_bank.gd")
const Terrace = preload("res://scripts/terrace.gd")
const CameraDirector = preload("res://scripts/camera_director.gd")
const Gfx = preload("res://scripts/gfx.gd")

const CAPTION_CUES := [
	{ "at": 0.6, "until": 3.4, "style": "title", "text": "THE PIGGY BANK" },
	{ "at": 4.0, "until": 7.2, "style": "caption", "text": "Meet Miko." },
	{ "at": 8.0, "until": 12.0, "style": "caption", "text": "He has a plan." },
	{ "at": 13.4, "until": 16.4, "style": "caption", "text": "A very good plan." },
	{ "at": 17.0, "until": 19.0, "style": "caption", "text": "BONK." },
	{ "at": 19.6, "until": 22.8, "style": "caption", "text": "The piggy has other ideas." },
	{ "at": 23.4, "until": 26.8, "style": "caption", "text": "Every little coin counts!" },
	{ "at": 27.4, "until": 29.6, "style": "quote", "text": "THE END" }
]

const EXPRESSION_CUES := [
	{ "at": 0.0, "name": "neutral" },
	{ "at": 5.0, "name": "happy" },
	{ "at": 7.8, "name": "excited" },
	{ "at": 10.5, "name": "happy" },
	{ "at": 16.9, "name": "shocked" },
	{ "at": 19.2, "name": "sad" },
	{ "at": 21.0, "name": "confused" },
	{ "at": 23.6, "name": "excited" },
	{ "at": 26.0, "name": "happy" }
]

var time := 0.0

var miko: Character
var piggy: Piggy
var terrace: Terrace
var camera: Camera3D
var director: CameraDirector
var coin: MeshInstance3D

var _labels := {}
var _fade: ColorRect

func _ready() -> void:
	_setup_environment()
	_setup_lights()

	terrace = Terrace.new()
	add_child(terrace)

	miko = Character.new()
	miko.position = Vector3(-1.6, 0, 0.7)
	add_child(miko)

	piggy = Piggy.new()
	piggy.position = terrace.table_position + Vector3(0, terrace.table_height + 0.09, 0)
	add_child(piggy)

	coin = MeshInstance3D.new()
	var coin_mesh := CylinderMesh.new()
	coin_mesh.top_radius = 0.1
	coin_mesh.bottom_radius = 0.1
	coin_mesh.height = 0.024
	coin.mesh = coin_mesh
	coin.rotation.x = PI / 2.0
	coin.material_override = Gfx.flat(Color(1.0, 0.86, 0.32))
	coin.visible = false
	add_child(coin)

	camera = Camera3D.new()
	camera.fov = 50.0
	camera.current = true
	add_child(camera)

	director = CameraDirector.new(camera)
	_setup_shots()

	_setup_ui()

func _setup_environment() -> void:
	var world := WorldEnvironment.new()
	var env := Environment.new()

	env.background_mode = Environment.BG_SKY

	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.2, 0.42, 0.75)
	sky_mat.sky_horizon_color = Color(0.55, 0.7, 0.85)
	sky_mat.ground_horizon_color = Color(0.55, 0.7, 0.85)
	sky_mat.ground_bottom_color = Color(0.42, 0.38, 0.32)
	sky.sky_material = sky_mat
	env.sky = sky

	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.5

	env.tonemap_mode = Environment.TONE_MAPPER_ACES

	env.glow_enabled = true
	env.glow_intensity = 0.4
	env.glow_bloom = 0.04

	env.fog_enabled = true
	env.fog_light_color = Color(0.72, 0.8, 0.88)
	env.fog_density = 0.006

	env.adjustment_enabled = true
	env.adjustment_contrast = 1.05
	env.adjustment_saturation = 1.12

	world.environment = env
	add_child(world)

func _setup_lights() -> void:
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52, -34, 0)
	sun.light_color = Color(1.0, 0.94, 0.82)
	sun.light_energy = 1.15
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 30.0
	add_child(sun)

	var fill := OmniLight3D.new()
	fill.position = Vector3(-3, 3, 4)
	fill.light_color = Color(0.7, 0.82, 1.0)
	fill.light_energy = 0.6
	fill.omni_range = 14.0
	add_child(fill)

	var bounce := OmniLight3D.new()
	bounce.position = Vector3(2.2, 1.6, 2.4)
	bounce.light_color = Color(1.0, 0.85, 0.65)
	bounce.light_energy = 0.55
	bounce.omni_range = 10.0
	add_child(bounce)

func _setup_shots() -> void:
	# Fast-paced cut list. A shot that starts away from the previous
	# shot's end position is a hard cut.

	# 01 - establishing wide.
	director.shot(0.0, 2.2,
		Vector3(2.4, 2.1, 6.8), Vector3(2.15, 2.0, 6.4),
		Vector3(0.7, 1.1, 0.1), Vector3(0.65, 1.1, 0.1))

	# 02 - CUT: tracking Miko walking in.
	director.shot(2.2, 4.4,
		Vector3(0.6, 1.6, 4.6), Vector3(0.3, 1.5, 4.2),
		Vector3(0.0, 1.1, 0.5), Vector3(0.0, 1.15, 0.5))

	# 03 - CUT: close on Miko, slow zoom.
	director.shot(4.4, 6.6,
		Vector3(0.9, 1.7, 3.0), Vector3(0.8, 1.65, 2.8),
		Vector3(0.35, 1.55, 0.7), Vector3(0.35, 1.55, 0.7),
		50.0, 42.0)

	# 04 - CUT: two-shot Miko + piggy.
	director.shot(6.6, 8.6,
		Vector3(1.4, 1.5, 3.6), Vector3(1.3, 1.45, 3.4),
		Vector3(0.5, 1.2, 0.3), Vector3(0.55, 1.2, 0.3))

	# 05 - CUT: piggy confused, zoom in.
	director.shot(8.6, 10.8,
		Vector3(2.0, 1.5, 2.4), Vector3(1.9, 1.45, 2.2),
		Vector3(1.15, 1.25, 0.3), Vector3(1.15, 1.25, 0.3),
		50.0, 44.0)

	# 06 - CUT: Miko raising the hammer.
	director.shot(10.8, 12.6,
		Vector3(1.2, 1.5, 3.0), Vector3(1.1, 1.45, 2.8),
		Vector3(0.4, 1.4, 0.6), Vector3(0.4, 1.4, 0.6))

	# 07 - CUT: hammer insert, punch out.
	director.shot(12.6, 14.4,
		Vector3(0.9, 1.9, 2.6), Vector3(0.85, 1.85, 2.5),
		Vector3(0.35, 1.85, 0.55), Vector3(0.35, 1.85, 0.55),
		44.0, 50.0)

	# 08 - CUT: nervous piggy.
	director.shot(14.4, 16.2,
		Vector3(1.9, 1.4, 2.2), Vector3(1.8, 1.38, 2.15),
		Vector3(1.1, 1.3, 0.3), Vector3(1.1, 1.3, 0.3))

	# 09 - CUT: Miko mischief.
	director.shot(16.2, 17.0,
		Vector3(1.0, 1.55, 2.6), Vector3(0.98, 1.55, 2.55),
		Vector3(0.4, 1.55, 0.55), Vector3(0.4, 1.55, 0.55))

	# 10 - CUT: WIDE impact with crash zoom.
	director.shot(17.0, 18.0,
		Vector3(2.2, 1.6, 4.4), Vector3(2.1, 1.55, 4.3),
		Vector3(0.6, 1.1, 0.2), Vector3(0.6, 1.1, 0.2),
		55.0, 45.0)

	# 11 - CUT: extreme close on the shocked face.
	director.shot(18.0, 19.6,
		Vector3(0.8, 1.65, 2.2), Vector3(0.78, 1.65, 2.15),
		Vector3(0.3, 1.7, 0.55), Vector3(0.3, 1.7, 0.55))

	# 12 - CUT: piggy laughing.
	director.shot(19.6, 21.4,
		Vector3(1.9, 1.5, 2.3), Vector3(1.85, 1.48, 2.25),
		Vector3(1.15, 1.35, 0.3), Vector3(1.15, 1.35, 0.3))

	# 13 - CUT: Miko confused, slow zoom.
	director.shot(21.4, 23.4,
		Vector3(1.0, 1.5, 2.7), Vector3(0.95, 1.48, 2.6),
		Vector3(0.35, 1.45, 0.6), Vector3(0.35, 1.45, 0.6),
		50.0, 46.0)

	# 14 - CUT: the coin flight.
	director.shot(23.4, 25.2,
		Vector3(1.4, 1.8, 3.0), Vector3(1.35, 1.75, 2.9),
		Vector3(0.4, 1.6, 0.4), Vector3(0.4, 1.6, 0.4))

	# 15 - CUT: happy two-shot.
	director.shot(25.2, 27.4,
		Vector3(1.5, 1.5, 3.6), Vector3(1.4, 1.45, 3.4),
		Vector3(0.6, 1.2, 0.2), Vector3(0.6, 1.2, 0.2))

	# 16 - CUT: end card pull-back.
	director.shot(27.4, 30.0,
		Vector3(1.0, 1.8, 4.6), Vector3(0.4, 2.2, 6.6),
		Vector3(0.5, 1.1, 0.0), Vector3(0.5, 1.0, 0.0),
		50.0, 48.0)

func _setup_ui() -> void:
	var layer := CanvasLayer.new()

	var caption := _make_label(30, Color(0.97, 0.93, 0.84), true, 0)
	caption.position = Vector2(55, 1075)
	caption.size = Vector2(610, 110)
	layer.add_child(caption)
	_labels["caption"] = caption

	var title := _make_label(52, Color(0.97, 0.92, 0.8), false, 5)
	title.position = Vector2(40, 410)
	title.size = Vector2(640, 170)
	layer.add_child(title)
	_labels["title"] = title

	var quote := _make_label(46, Color(0.97, 0.92, 0.8), false, 8)
	quote.position = Vector2(40, 150)
	quote.size = Vector2(640, 120)
	layer.add_child(quote)
	_labels["quote"] = quote

	_fade = ColorRect.new()
	_fade.color = Color(0.02, 0.02, 0.03, 0.0)
	_fade.position = Vector2.ZERO
	_fade.size = Vector2(720, 1280)
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(_fade)

	add_child(layer)

func _make_label(font_size: int, color: Color, italic := false, spacing := 0) -> Label:
	var label := Label.new()
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART

	var system := SystemFont.new()
	system.font_names = PackedStringArray(["Georgia", "Times New Roman", "serif"])
	system.font_italic = italic

	var variation := FontVariation.new()
	variation.base_font = system
	variation.spacing_glyph = spacing

	label.add_theme_font_override("font", variation)
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_color_override("font_color", color)
	label.add_theme_color_override("font_outline_color", Color(0.03, 0.02, 0.02, 0.9))
	label.add_theme_constant_override("outline_size", 8)
	label.modulate.a = 0.0

	return label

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
	# ---------- Miko ----------

	# Face the walking direction; angle toward the piggy for the action.
	miko.rotation.y = _kf(time, [
		[0, PI / 2], [4.6, PI / 2], [5.2, 0.0],
		[9.0, 0.0], [10.0, 0.35], [18.6, 0.35],
		[19.4, 0.1], [30, 0.1]
	])

	miko.position.x = _kf(time, [[0, -1.6], [4.6, 0.1], [9.5, 0.1], [12.0, 0.28]])
	miko.position.z = _kf(time, [[0, 0.7], [4.6, 0.75], [9.5, 0.75], [12.0, 0.55]])

	miko.state.walk = _kf(time, [
		[0.8, 0], [1.6, 1], [4.2, 1], [4.8, 0],
		[9.8, 0], [10.3, 0.6], [11.8, 0.6], [12.2, 0]
	])

	miko.state.wave = _kf(time, [[5.2, 0], [5.6, 1], [7.0, 1], [7.4, 0]])

	miko.state.hammer_raise = _kf(time, [
		[10.5, 0], [12.5, 1], [16.4, 1], [16.8, 0.9]
	])

	miko.state.hammer_swing = _kf(time, [
		[16.5, 0], [16.9, 1], [17.6, 1], [18.2, 0]
	])

	miko.state.reach = _kf(time, [[23.4, 0], [24.2, 1], [30, 1]])

	miko.state.bounce = _kf(time, [[25.0, 0], [25.6, 1], [27, 0.5], [29, 1]])

	miko.hammer.visible = time >= 10.5 and time < 18.6

	var expression := "neutral"

	for cue in EXPRESSION_CUES:
		if time >= cue.at:
			expression = cue.name

	miko.set_expression(expression)

	# ---------- Piggy ----------

	piggy.state.hop = _kf(time, [
		[16.8, 0], [17.1, 1], [17.6, 1], [18.0, 0.3], [18.2, 0],
		[21.0, 0], [21.2, 0.6], [21.5, 0], [21.7, 0.5], [22.0, 0]
	])

	piggy.state.wobble = _kf(time, [[17.0, 0], [17.2, 1], [18.0, 1], [18.6, 0]])

	piggy.state.look_x = _kf(time, [
		[0, 0], [3, -0.5], [8, -0.8], [16, -0.8],
		[20, -0.3], [23, -0.5], [25, -0.2]
	])

	piggy.state.shocked = _kf(time, [[16.8, 0], [17.0, 1], [19.0, 1], [19.6, 0]])
	piggy.state.happy = _kf(time, [[20.5, 0], [21.0, 1]])
	piggy.state.spit = _kf(time, [[23.8, 0], [24.1, 1], [24.6, 0]])

	# ---------- Table reaction ----------

	var hit := _kf(time, [[17.05, 0], [17.15, 1], [18.0, 1], [18.4, 0]])
	terrace.table_node.rotation.z = sin(time * 30.0) * 0.02 * hit

	# ---------- Coin ----------

	var coin_t := _kf(time, [[24.0, 0], [25.2, 1]])

	coin.visible = time >= 24.0 and time <= 29.9
	coin.position = (
		Vector3(1.15, 1.5, 0.42).lerp(Vector3(-0.55, 1.5, 1.0), coin_t) +
		Vector3(0, sin(coin_t * PI) * 1.1, 0)
	)
	coin.rotation.y = time * 6.0

	# ---------- Eyeline ----------
	# The character always focuses on the action, never the camera
	# (except when he is deliberately greeting the viewer).

	var look_target: Vector3

	if time < 4.8:
		look_target = miko.position + Vector3(2.5, 1.2, -1.0)
	elif time < 7.2:
		look_target = camera.position
	elif time < 23.2:
		look_target = piggy.position + Vector3(0, 0.45, 0)
	elif time < 26.2:
		look_target = coin.position
	else:
		look_target = camera.position

	miko.look_at_world(look_target)

func _update_ui() -> void:
	for key in _labels:
		_labels[key].modulate.a = 0.0

	for cue in CAPTION_CUES:
		if time < cue.at or time > cue.until:
			continue

		var alpha := minf(
			clampf((time - cue.at) / 0.4, 0.0, 1.0),
			clampf((cue.until - time) / 0.4, 0.0, 1.0)
		)

		var label: Label = _labels[cue.style]
		label.text = cue.text
		label.modulate.a = alpha

	_fade.color.a = clampf((time - 29.2) / 0.8, 0.0, 1.0)

func _process(delta: float) -> void:
	time += delta

	_update_story()

	miko.update(time, delta)
	piggy.update(time, delta)

	director.update(time)

	# Small impact shake.
	var shake := _kf(time, [[17.02, 0], [17.08, 1], [17.5, 0.15], [17.8, 0]])
	camera.position += Vector3(sin(time * 90.0) * 0.012, cos(time * 70.0) * 0.008, 0) * shake

	_update_ui()
