shader_type sky;

// =====================================================
// NIGHT SKY
// Gradient night, twinkling stars and a soft moon.
// =====================================================

uniform vec3 top_color : source_color = vec3(0.012, 0.02, 0.055);
uniform vec3 horizon_color : source_color = vec3(0.09, 0.13, 0.24);
uniform vec3 moon_direction = vec3(-0.1, 0.48, -0.87);
uniform float star_density = 0.93;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

void sky() {
	float h = clamp(EYEDIR.y, 0.0, 1.0);
	vec3 col = mix(horizon_color, top_color, pow(h, 0.55));

	// Twinkling star field.
	vec2 uv = vec2(atan(EYEDIR.x, EYEDIR.z), asin(clamp(EYEDIR.y, -1.0, 1.0))) * 35.0;
	vec2 cell = floor(uv);
	float rnd = hash21(cell);

	if (rnd > star_density && EYEDIR.y > 0.02) {
		vec2 f = fract(uv) - 0.5;
		float d = length(f);
		float twinkle = 0.55 + 0.45 * sin(TIME * (1.0 + rnd * 4.0) + rnd * 40.0);
		col += vec3(0.85, 0.9, 1.0) * smoothstep(0.3, 0.0, d) * twinkle * 0.7;
	}

	// Moon disc with halo.
	float m = dot(normalize(EYEDIR), normalize(moon_direction));
	col += vec3(1.0, 0.94, 0.78) * smoothstep(0.9986, 0.9994, m) * 1.6;
	col += vec3(0.5, 0.55, 0.7) * smoothstep(0.965, 0.999, m) * 0.22;

	COLOR = col;
}
