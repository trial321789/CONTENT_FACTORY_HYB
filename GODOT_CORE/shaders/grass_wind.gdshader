shader_type spatial;
render_mode cull_disabled, specular_disabled;

// Grass blade with a gentle wind sway.

uniform vec3 base_color : source_color = vec3(0.1, 0.24, 0.18);
uniform vec3 tip_color : source_color = vec3(0.24, 0.44, 0.3);

void vertex() {
	vec3 world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float phase = world.x * 1.7 + world.z * 1.3;
	float bend = sin(TIME * 1.4 + phase) * 0.09 * UV.y;
	VERTEX.x += bend;
	VERTEX.z += bend * 0.6;
}

void fragment() {
	ALBEDO = mix(base_color, tip_color, UV.y);
	ROUGHNESS = 0.9;
}
