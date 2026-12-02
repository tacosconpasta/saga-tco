namespace SagaAPI.Models.DTOs;

public enum Rol
{
    Turista,
    Proveedor,
    Admin
}

public enum CategoriaActividad
{
    Artesania,
    Gastronomia,
    Naturaleza,
    Ceremonia,
    Aventura
}

// No lleva password_hash: la contraseña se compara dentro de la base y la columna
// nunca se lee hacia la aplicación.
public class Usuario
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public Rol Rol { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public List<CategoriaActividad> Intereses { get; set; } = [];
    public string? RegionFavorita { get; set; }
    public string? NombreEmprendimiento { get; set; }
    public string? DescripcionEmprendimiento { get; set; }
    public bool Activo { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? UltimoLogin { get; set; }
}
