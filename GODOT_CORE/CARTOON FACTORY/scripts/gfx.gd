extends RefCounted

# =====================================================
# GFX HELPERS
# Shared materials and procedural meshes for the
# cartoon factory. No external assets.
# =====================================================

static func standard(color: Color, roughness := 0.8, emissive := Color.BLACK, energy := 0.0) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = roughness
	if energy > 0.0:
		mat.emission_enabled = true
		mat.emission = emissive
		mat.emission_energy_multiplier = energy
	return mat

static func flat(color: Color) -> StandardMaterial3D:
	# Unshaded material for faces and graphic details.
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	return mat

static func mouth_arc(radius := 0.12, sweep := PI * 0.6, thickness := 0.018, segments := 18) -> ArrayMesh:
	# A flat curved band facing +Z - used for smiles and frowns.
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var start := -PI / 2.0 - sweep / 2.0

	for i in segments:
		var a0 := start + sweep * i / segments
		var a1 := start + sweep * (i + 1) / segments

		var p0i := Vector3(cos(a0), sin(a0), 0) * (radius - thickness)
		var p0o := Vector3(cos(a0), sin(a0), 0) * (radius + thickness)
		var p1i := Vector3(cos(a1), sin(a1), 0) * (radius - thickness)
		var p1o := Vector3(cos(a1), sin(a1), 0) * (radius + thickness)

		st.set_normal(Vector3.BACK)
		st.add_vertex(p0i)
		st.add_vertex(p1i)
		st.add_vertex(p1o)

		st.set_normal(Vector3.BACK)
		st.add_vertex(p0i)
		st.add_vertex(p1o)
		st.add_vertex(p0o)

	return st.commit()
