extends Node3D

# =====================================================
# STICK MAN TEST 01
# A 12-second character trial: expressions, wave,
# shrug, walk cycle, point and laugh.
# Rendered with Movie Maker at 30 FPS.
# =====================================================

const Stickman = preload("res://scripts/stickman.gd")
const Stage = preload("res://scripts/stage.gd")

var time := 0.0

var stick: Stickman
var camera: Camera3D
var caption: Label

func _ready() -> void:
	_setup_environment()
	_setup_lights()

	var stage := Stage.new()
	add_child(stage)

	stick = Stickman.new()
	add_child(stick)

	camera = Camera3D.new()
	camera.fov = 50.0
	camera.current = true
	add_child(camera)

	_setup_captions()

func _setup_environment() -> void:
	var world := WorldEnvironment.new()
	var env := Environment.new()

	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.05, 0.07, 0.09)

	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.55, 0.62, 0.75)
	env.ambient_light_energy = 0.55

	env.tonemap_mode = Environment.TONE_MAPPER_ACES

	env.glow_enabled = true
	env.glow_intensity = 0.5
	env.glow_bloom = 0.05

	env.fog_enabled = true
	env.fog_light_color = Color(0.05, 0.08, 0.1)
	env.fog_density = 0.012

	world.environment = env
	add_child(world)

func _setup_lights() -> void:
	var key := DirectionalLight3D.new()
	key.rotation_degrees = Vector3(-42, 24, 0)
	key.light_color = Color(1.0, 0.93, 0.82)
	key.light_energy = 1.5
	key.shadow_enabled = true
	add_child(key)

	var warm := OmniLight3D.new()
	warm.position = Vector3(0, 3.2, 1.5)
	warm.light_color = Color(1.0, 0.75, 0.45)
	warm.light_energy = 2.5
	warm.omni_range = 10.0
	add_child(warm)

func _setup_captions() -> void:
	var layer := CanvasLayer.new()

	var label := Label.new()
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	var system := SystemFont.new()
	system.font_names = PackedStringArray(["Georgia", "Times New Roman", "serif"])

	var variation := FontVariation.new()
	variation.base_font = system
	variation.spacing_glyph = 2

	label.add_theme_font_override("font", variation)
	label.add_theme_font_size_override("font_size", 26)
	label.add_theme_color_override("font_color", Color(0.96, 0.9, 0.8))
	label.add_theme_color_override("font_outline_color", Color(0.02, 0.02, 0.03, 0.9))
	label.add_theme_constant_override("outline_size", 7)

	label.position = Vector2(40, 1120)
	label.size = Vector2(640, 80)

	layer.add_child(label)
	add_child(layer)

	caption = label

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

func _caption_for(t: float) -> String:
	if t < 1.8:
		return 'STICK MAN  ·  TEST 01'
	if t < 4.3:
		return 'HAPPY  +  WAVE'
	if t < 5.2:
		return 'SURPRISED'
	if t < 6.2:
		return 'SHRUG'
	if t < 9.2:
		return 'WALK CYCLE'
	if t < 10.6:
		return 'POINT'
	return 'LAUGH'

func _expression_for(t: float) -> String:
	if t < 1.8:
		return 'neutral'
	if t < 4.3:
		return 'happy'
	if t < 5.2:
		return 'surprised'
	if t < 6.2:
		return 'neutral'
	if t < 10.6:
		return 'happy'
	return 'laugh'

func _process(delta: float) -> void:
	time += delta

	stick.state.walk = _kf(time, [[6.2, 0], [6.6, 1], [8.6, 1], [9.0, 0]])
	stick.state.wave = _kf(time, [[2.0, 0], [2.4, 1], [3.9, 1], [4.2, 0]])
	stick.state.shrug = _kf(time, [[4.6, 0], [5.0, 1], [6.0, 1], [6.3, 0]])
	stick.state.point = _kf(time, [[9.2, 0], [9.5, 1], [10.4, 1], [10.7, 0]])
	stick.state.laugh = _kf(time, [[10.6, 0], [11.0, 1]])
	stick.state.bounce = stick.state.laugh
	stick.state.look_y = _kf(time, [[4.4, 0], [4.8, 0.5], [5.6, 0.5], [6.0, 0]])

	stick.position.x = lerpf(-0.5, 0.45, _kf(time, [[6.4, 0], [8.8, 1]]))
	stick.rotation.y = _kf(time, [[6.4, 0], [6.9, 0.35], [8.8, 0.35], [9.2, 0]])

	stick.set_expression(_expression_for(time))
	stick.update(time, delta)

	var push := clampf(time / 12.0, 0.0, 1.0)

	camera.position = Vector3(0, lerpf(1.75, 1.6, push), lerpf(5.8, 5.1, push))
	camera.look_at(Vector3(0, 1.35, 0))

	caption.text = _caption_for(time)
