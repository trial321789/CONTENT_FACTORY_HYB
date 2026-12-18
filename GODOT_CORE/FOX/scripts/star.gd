extends Node3D

# =====================================================
# STAR PROP
# Extruded golden star with a soft additive halo and
# its own light.
# =====================================================

const Gfx = preload("res://scripts/gfx.gd")

var material: StandardMaterial3D
var halo: MeshInstance3D
var light: OmniLight3D
var mesh_node: MeshInstance3D

func _ready() -> void:
	mesh_node = MeshInstance3D.new()
	mesh_node.mesh = Gfx.star_mesh(0.5, 0.21, 0.12)

	material = StandardMaterial3D.new()
	material.albedo_color = Color(1.0, 0.84, 0.36)
	material.emission_enabled = true
	material.emission = Color(1.0, 0.7, 0.18)
	material.emission_energy_multiplier = 0.6
	material.roughness = 0.35
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	mesh_node.material_override = material
	add_child(mesh_node)

	halo = Gfx.billboard(Gfx.glow_texture(160, Color(1.0, 0.9, 0.55)), 1.8)
	add_child(halo)

	light = OmniLight3D.new()
	light.light_color = Color(1.0, 0.83, 0.45)
	light.omni_range = 8.0
	light.light_energy = 1.0
	add_child(light)

func set_glow(amount: float) -> void:
	material.emission_energy_multiplier = 0.4 + amount * 1.2
	halo.material_override.albedo_color.a = 0.25 + amount * 0.5
	light.light_energy = 0.3 + amount * 1.8

func spin(time: float) -> void:
	# Gentle swing so the extruded star never turns edge-on.
	mesh_node.rotation.y = sin(time * 0.5) * 0.6
