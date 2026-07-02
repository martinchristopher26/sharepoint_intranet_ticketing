namespace PhmLoans.Intranet.Server.Models
{
    using System.ComponentModel.DataAnnotations;

    public class TicketingSubmitModel
    {
        [Required]
        [StringLength(100)]
        public string Department { get; set; } = string.Empty;

        [Required]
        [StringLength(200)]
        public string Subject { get; set; } = string.Empty;

        [Required]
        [StringLength(2000)]
        public string Description { get; set; } = string.Empty;

        [Required]
        [StringLength(100)]
        public string Username { get; set; } = string.Empty;

        [StringLength(200)]
        public string? SourcePage { get; set; }
    }
}
