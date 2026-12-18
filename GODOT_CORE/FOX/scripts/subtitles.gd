extends CanvasLayer

# =====================================================
# SUBTITLE & TITLE SYSTEM
# Cue-driven typography with fade in/out, a caption
# scrim and the closing fade to black.
# =====================================================

var cues: Array = []

var _labels := {}
var _scrim: TextureRect
var _fade: ColorRect

func _ready() -> void:
	_build()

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
	label.add_theme_color_override("font_outline_color", Color(0.02, 0.02, 0.03, 0.9))
	label.add_theme_constant_override("outline_size", 7)

	label.modulate.a = 0.0
	return label

func _build() -> void:
	# Caption scrim.
	var gradient := Gradient.new()
	gradient.set_color(0, Color(0.01, 0.02, 0.04, 0.0))
	gradient.set_color(1, Color(0.01, 0.02, 0.04, 0.82))

	var texture := GradientTexture2D.new()
	texture.gradient = gradient
	texture.fill_from = Vector2(0, 0)
	texture.fill_to = Vector2(0, 1)
	texture.width = 8
	texture.height = 256

	_scrim = TextureRect.new()
	_scrim.texture = texture
	_scrim.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_scrim.stretch_mode = TextureRect.STRETCH_SCALE
	_scrim.position = Vector2(0, 930)
	_scrim.size = Vector2(720, 350)
	_scrim.modulate.a = 0.0
	add_child(_scrim)

	# Title.
	var title := _make_label(52, Color(0.96, 0.91, 0.81), false, 4)
	title.position = Vector2(40, 420)
	title.size = Vector2(640, 170)
	add_child(title)
	_labels["title"] = title

	# Kicker.
	var kicker := _make_label(18, Color(1.0, 0.84, 0.5), false, 3)
	kicker.position = Vector2(40, 586)
	kicker.size = Vector2(640, 44)
	add_child(kicker)
	_labels["kicker"] = kicker

	# Quote.
	var quote := _make_label(38, Color(0.96, 0.91, 0.81), true, 1)
	quote.position = Vector2(60, 250)
	quote.size = Vector2(600, 220)
	add_child(quote)
	_labels["quote"] = quote

	# Caption.
	var caption := _make_label(28, Color(0.95, 0.9, 0.8), true, 0)
	caption.position = Vector2(55, 1080)
	caption.size = Vector2(610, 110)
	add_child(caption)
	_labels["caption"] = caption

	# Fade to black.
	_fade = ColorRect.new()
	_fade.color = Color(0.01, 0.02, 0.04, 0.0)
	_fade.position = Vector2.ZERO
	_fade.size = Vector2(720, 1280)
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_fade)

func _fade_alpha(time: float, at: float, until: float, fade := 0.5) -> float:
	return minf(
		clampf((time - at) / fade, 0.0, 1.0),
		clampf((until - time) / fade, 0.0, 1.0)
	)

func update(time: float) -> void:
	for key in _labels:
		_labels[key].modulate.a = 0.0

	var caption_alpha := 0.0

	for cue in cues:
		if time < cue.at or time > cue.until:
			continue

		var alpha := _fade_alpha(time, cue.at, cue.until)
		var label: Label = _labels[cue.style]

		label.text = cue.text
		label.modulate.a = alpha

		if cue.style == "caption":
			caption_alpha = maxf(caption_alpha, alpha)

	_scrim.modulate.a = caption_alpha
	_fade.color.a = clampf((time - 58.4) / 1.4, 0.0, 1.0)
