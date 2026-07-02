namespace PhmLoans.Intranet.Server.Services
{
    using PhmLoans.Intranet.Server.Models;

    public class TicketingService
    {
        private readonly FreshWorksClient _freshWorksClient;

        public TicketingService(FreshWorksClient freshWorksClient)
        {
            _freshWorksClient = freshWorksClient;
        }
            
        /// <summary>
        /// Gets all tickets for a user by their email
        /// </summary>
        public async Task<List<TicketingListModel>> GetUserTicketsAsync(string userEmail, int page = 1, int perPage = 100, CancellationToken cancellationToken = default)
        {
            var response = await _freshWorksClient.GetTicketsAsync(userEmail, perPage, page, cancellationToken);

            if (response?.Tickets == null)
            {
                return new List<TicketingListModel>();
            }

            // Map FreshService tickets to our internal model
            // Note: For list view, we don't have requestor details (only in detail view)
            return response.Tickets.Select(ticket => MapToTicketingListModel(ticket, null)).ToList();
        }

        /// <summary>
        /// Gets a specific ticket by ID with full requestor details
        /// </summary>
        public async Task<TicketingListModel?> GetTicketDetailsAsync(long ticketId, CancellationToken cancellationToken = default)
        {
            var ticketWithRequestor = await _freshWorksClient.GetTicketDetailsAsync(ticketId, cancellationToken);

            if (ticketWithRequestor?.Ticket == null)
            {
                return null;
            }

            return MapToTicketingListModel(ticketWithRequestor.Ticket, ticketWithRequestor.Requester);
        }

        /// <summary>
        /// Creates a new ticket in FreshService
        /// </summary>
        public async Task<TicketingListModel?> CreateTicketAsync(TicketingSubmitModel model, CancellationToken cancellationToken = default)
        {
            var request = new CreateTicketRequest
            {
                Subject = model.Subject,
                Description = model.Description,
                Email = GetEmailFromUsername(model.Username),
                Priority = 1, // Default priority
                Status = 2, // Open status
                Custom_Fields = new Dictionary<string, object>
                {
                    { "department", model.Department },
                    { "source_page", model.SourcePage ?? string.Empty }
                }
            };

            var createdTicket = await _freshWorksClient.CreateTicketAsync(request, cancellationToken);

            if (createdTicket == null)
            {
                return null;
            }

            return MapToTicketingListModel(createdTicket, null);
        }

        /// <summary>
        /// Maps FreshServiceTicket to TicketingListModel
        /// </summary>
        private TicketingListModel MapToTicketingListModel(FreshServiceTicket ticket, FreshServiceRequestor? requestor)
        {
            var model = new TicketingListModel
            {
                Id = (int)ticket.Id,
                Subject = ticket.Subject,
                Description = ticket.Description_Text,
                Username = GetUsernameFromTicket(ticket, requestor),
                Department = GetCustomFieldValue(ticket.Custom_Fields, "department") ?? "General",
                SourcePage = GetCustomFieldValue(ticket.Custom_Fields, "source_page"),
                Status = MapStatus(ticket.Status),
                CreatedDate = ticket.Created_At,
                UpdatedDate = ticket.Updated_At != ticket.Created_At ? ticket.Updated_At : null,
                AssignedTo = null, // Could be mapped from responder_id if needed
                Resolution = ticket.Resolution_Notes
            };

            // Add requestor information if available
            if (requestor != null)
            {
                model.RequesterName = GetRequesterFullName(requestor);
                model.RequesterEmail = requestor.Primary_Email;
                model.RequesterPhone = requestor.Work_Phone_Number ?? requestor.Mobile_Phone_Number;
            }

            return model;
        }

        /// <summary>
        /// Gets the full name of the requestor
        /// </summary>
        private string GetRequesterFullName(FreshServiceRequestor requestor)
        {
            var firstName = requestor.First_Name?.Trim();
            var lastName = requestor.Last_Name?.Trim();

            if (!string.IsNullOrEmpty(firstName) && !string.IsNullOrEmpty(lastName))
            {
                return $"{firstName} {lastName}";
            }
            else if (!string.IsNullOrEmpty(firstName))
            {
                return firstName;
            }
            else if (!string.IsNullOrEmpty(lastName))
            {
                return lastName;
            }
            else
            {
                return "Unknown User";
            }
        }

        /// <summary>
        /// Maps FreshService status codes to our internal status strings
        /// </summary>
        private string MapStatus(int statusCode)
        {
            return statusCode switch
            {
                2 => "Open",
                3 => "Pending",
                4 => "Resolved",
                5 => "Closed",
                _ => "Open"
            };
        }

        /// <summary>
        /// Extracts custom field value from the dictionary
        /// </summary>
        private string? GetCustomFieldValue(Dictionary<string, object?>? customFields, string fieldName)
        {
            if (customFields == null || !customFields.ContainsKey(fieldName))
            {
                return null;
            }

            return customFields[fieldName]?.ToString();
        }

        /// <summary>
        /// Gets username from ticket using requestor info if available
        /// </summary>
        private string GetUsernameFromTicket(FreshServiceTicket ticket, FreshServiceRequestor? requestor)
        {
            if (requestor != null)
            {
                return requestor.Primary_Email;
            }

            // Fallback if requestor info not available
            return $"User_{ticket.Requester_Id}";
        }

        /// <summary>
        /// Converts username to email (placeholder - adjust based on your user system)
        /// </summary>
        private string GetEmailFromUsername(string username)
        {
            // Placeholder implementation - replace with actual user lookup logic
            // For now, assuming username might be an email or needs a domain appended
            if (username.Contains('@'))
            {
                return username;
            }

            return $"{username}@yourdomain.com";
        }
    }
}