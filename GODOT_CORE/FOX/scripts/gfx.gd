extends RefCounted

# =====================================================
# GFX HELPERS
# Shared procedural textures, meshes and materials used
# by the Godot film systems. No external assets.
# =====================================================

static func standard(color: Color, roughness := 0.85, emissive := Color.BLACK, energy := 0.0) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = roughness
	if energy > 0.0:
		mat.emission_enabled = true
		mat.emission = emissive
		mat.emission_energy_multiplier = energy
	return mat

static func glow_texture(size := 128, tint := Color(1.0, 0.9, 0.6)) -> ImageTexture:
	var img := Image.create(size, size, false, Image.FORMAT_RGBA8)
	var center := (size - 1) / 2.0
	for y in size:
		for x in size:
			var d: float = Vector2(x - center, y - center).length() / center
			var a := clampf(1.0 - d, 0.0, 1.0)
			a = pow(a, 2.2)
			img.set_pixel(x, y, Color(tint.r, tint.g, tint.b, a))
	return ImageTexture.create_from_image(img)

static func billboard(tex: Texture2D, size: float, color := Color.WHITE) -> MeshInstance3D:
	var quad := QuadMesh.new()
	quad.size = Vector2(size, size)

	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.albedo_texture = tex
	mat.albedo_color = color
	mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED

	var mesh := MeshInstance3D.new()
	mesh.mesh = quad
	mesh.material_override = mat
	mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mesh

static func star_mesh(outer := 0.5, inner := 0.22, depth := 0.12) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var pts: Array[Vector2] = []
	for i in 10:
		var r := outer if i % 2 == 0 else inner
		var a := -PI / 2.0 + i * PI / 5.0
		pts.append(Vector2(cos(a) * r, sin(a) * r))

	var half := depth / 2.0

	# Front and back faces.
	for i in 10:
		var p1 := pts[i]
		var p2 := pts[(i + 1) % 10]
		_tri(st, Vector3(0, 0, half), Vector3(p1.x, p1.y, half), Vector3(p2.x, p2.y, half))
		_tri(st, Vector3(0, 0, -half), Vector3(p2.x, p2.y, -half), Vector3(p1.x, p1.y, -half))

	# Sides.
	for i in 10:
		var p1 := pts[i]
		var p2 := pts[(i + 1) % 10]
		var f1 := Vector3(p1.x, p1.y, half)
		var f2 := Vector3(p2.x, p2.y, half)
		var b1 := Vector3(p1.x, p1.y, -half)
		var b2 := Vector3(p2.x, p2.y, -half)
		_tri(st, f1, b1, b2)
		_tri(st, f1, b2, f2)

	return st.commit()

static func _tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3) -> void:
	var normal := (b - a).cross(c - a).normalized()
	st.set_normal(normal)
	st.add_vertex(a)
	st.add_vertex(b)
	st.add_vertex(c)

static func ribbon(points: PackedVector3Array, width: float, y := 0.015) -> ArrayMesh:
	# Builds a flat ribbon along a polyline - used for the forest path.
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	for i in points.size() - 1:
		var a := points[i]
		var b := points[i + 1]
		var dir := (b - a)
		dir.y = 0
		dir = dir.normalized()
		var side := Vector3(-dir.z, 0, dir.x) * width * 0.5

		var a1 := Vector3(a.x, y, a.z) - side
		var a2 := Vector3(a.x, y, a.z) + side
		var b1 := Vector3(b.x, y, b.z) - side
		var b2 := Vector3(b.x, y, b.z) + side

		_flat_tri(st, a1, b1, b2)
		_flat_tri(st, a1, b2, a2)

	return st.commit()

static func _flat_tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3) -> void:
	st.set_normal(Vector3.UP)
	st.add_vertex(a)
	st.add_vertex(b)
	st.add_vertex(c)
