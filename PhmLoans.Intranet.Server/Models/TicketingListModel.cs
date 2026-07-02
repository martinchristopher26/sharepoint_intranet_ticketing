namespace PhmLoans.Intranet.Server.Models
{
    public class TicketingListModel
    {
        public int Id { get; set; }
        public string Department { get; set; } = string.Empty;
        public string Subject { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public string? SourcePage { get; set; }
        public string Status { get; set; } = "Open";
        public DateTime CreatedDate { get; set; }
        public DateTime? UpdatedDate { get; set; }
        public string? AssignedTo { get; set; }
        public string? Resolution { get; set; }

        // Requestor information
        public string? RequesterName { get; set; }
        public string? RequesterEmail { get; set; }
        public string? RequesterPhone { get; set; }
    }
}
