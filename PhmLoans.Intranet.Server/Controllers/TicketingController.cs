namespace PhmLoans.Intranet.Server.Controllers
{
    using Microsoft.AspNetCore.Http;
    using Microsoft.AspNetCore.Mvc;
    using PhmLoans.Intranet.Server.Handler;
    using PhmLoans.Intranet.Server.Models;
    using PhmLoans.Intranet.Server.Services;
    using System.Collections.Generic;
    using System.Linq;
    using System.Security.Claims;

    [Route("api/[controller]")]
    [ApiController]
    public class TicketingController : ControllerBase
    {
        private readonly TicketingService _ticketingService;
        private readonly JWTTokenHandler _jwtTokenHandler;
        // In-memory storage for mock data (keeping for backward compatibility with seed endpoint)
        private static List<TicketingListModel> _tickets = new List<TicketingListModel>();
        private static int _nextId = 1;

        public TicketingController(TicketingService ticketingService, JWTTokenHandler jwtTokenHandler)
        {
            _ticketingService = ticketingService;
            _jwtTokenHandler = jwtTokenHandler;
        }

        private ClaimsPrincipal? ValidateTokenFromQuery(out IActionResult? errorResult)
        {
            errorResult = null;
            var token = HttpContext.Request.Query["token"].FirstOrDefault();
            if (string.IsNullOrWhiteSpace(token))
            {
                errorResult = Unauthorized(new { error = "Missing JWT token in query string." });
                return null;
            }

            var principal = _jwtTokenHandler.ValidateToken(token, out var validatedToken);
            if (principal == null)
            {
                errorResult = Unauthorized(new { error = "Invalid or expired JWT token." });
                return null;
            }
            return principal;
        }


        /// <summary>
        /// Get all tickets for a specific user
        /// </summary>
        /// <param name="email">The user email to filter tickets by</param>
        /// <param name="status">Optional status filter (Open, In Progress, Closed)</param>
        /// <returns>List of tickets</returns>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<TicketingListModel>>> GetTickets(
      [FromQuery] string email,
      [FromQuery] string? status = null,
      [FromQuery] int page = 1,
      [FromQuery] int perPage = 100,
      CancellationToken cancellationToken = default)
        {
            //var principal = ValidateTokenFromQuery(out var errorResult);
            //if (principal == null)
            //    throw new UnauthorizedAccessException();

            if (string.IsNullOrWhiteSpace(email))
            {
                return BadRequest(new { error = "Email is required" });
            }

            if (page < 1)
            {
                return BadRequest(new { error = "Page must be greater than 0" });
            }

            if (perPage < 1 || perPage > 100)
            {
                return BadRequest(new { error = "PerPage must be between 1 and 100" });
            }

            try
            {
                var tickets = await _ticketingService.GetUserTicketsAsync(email, page, perPage, cancellationToken);

                // Apply status filter if provided
                if (!string.IsNullOrWhiteSpace(status))
                {
                    tickets = tickets.Where(t => t.Status.Equals(status, StringComparison.OrdinalIgnoreCase)).ToList();
                }

                return Ok(tickets);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to retrieve tickets", details = ex.Message });
            }
        }

        /// <summary>
        /// Submit a new ticket
        /// </summary>
        /// <param name="model">The ticket submission data</param>
        /// <returns>The created ticket</returns>
        [HttpPost]
        public async Task<ActionResult<TicketingListModel>> SubmitTicket(
            [FromBody] TicketingSubmitModel model,
            CancellationToken cancellationToken = default)
        {
            //var principal = ValidateTokenFromQuery(out var errorResult);
            //if (principal == null)
            //    throw new UnauthorizedAccessException();

            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var createdTicket = await _ticketingService.CreateTicketAsync(model, cancellationToken);

                if (createdTicket == null)
                {
                    return StatusCode(500, new { error = "Failed to create ticket" });
                }

                return CreatedAtAction(
                    nameof(GetTicket),
                    new { id = createdTicket.Id },
                    createdTicket
                );
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to create ticket", details = ex.Message });
            }
        }

        /// <summary>
        /// Get a specific ticket by ID
        /// </summary>
        /// <param name="id">The ticket ID</param>
        /// <returns>Ticket details</returns>
        [HttpGet("{id:int}")]
        public async Task<ActionResult<TicketingListModel>> GetTicket(
            int id,
            CancellationToken cancellationToken = default)
        {
            var principal = ValidateTokenFromQuery(out var errorResult);
            if (principal == null)
                throw new UnauthorizedAccessException();
            try
            {
                var ticket = await _ticketingService.GetTicketDetailsAsync(id, cancellationToken);

                if (ticket == null)
                {
                    return NotFound(new { error = $"Ticket {id} not found" });
                }

                return Ok(ticket);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to retrieve ticket", details = ex.Message });
            }
        }

        /// <summary>
        /// Update an existing ticket (for future use - admin updates)
        /// </summary>
        /// <param name="id">The ticket ID</param>
        /// <param name="updates">The fields to update</param>
        /// <returns>The updated ticket</returns>
        [HttpPatch("{id:int}")]
        public ActionResult<TicketingListModel> UpdateTicket(
            int id,
            [FromBody] TicketUpdateModel updates)
        {
            var principal = ValidateTokenFromQuery(out var errorResult);
            if (principal == null)
                throw new UnauthorizedAccessException();
            // Keeping the old in-memory implementation for now
            // This would need to be implemented via FreshService API update endpoint
            var ticket = _tickets.FirstOrDefault(t => t.Id == id);

            if (ticket == null)
            {
                return NotFound(new { error = $"Ticket {id} not found" });
            }

            // Update only provided fields
            if (updates.Status != null)
            {
                ticket.Status = updates.Status;
            }

            if (updates.AssignedTo != null)
            {
                ticket.AssignedTo = updates.AssignedTo;
            }

            if (updates.Resolution != null)
            {
                ticket.Resolution = updates.Resolution;
            }

            ticket.UpdatedDate = DateTime.UtcNow;

            return Ok(ticket);
        }

        /// <summary>
        /// Delete a ticket (for testing purposes)
        /// </summary>
        /// <param name="id">The ticket ID</param>
        /// <returns>Success message</returns>
        [HttpDelete("{id:int}")]
        public ActionResult DeleteTicket(int id)
        {
            var principal = ValidateTokenFromQuery(out var errorResult);
            if (principal == null)
                throw new UnauthorizedAccessException();
            // Keeping the old in-memory implementation for now
            // This would need to be implemented via FreshService API delete endpoint
            var ticket = _tickets.FirstOrDefault(t => t.Id == id);

            if (ticket == null)
            {
                return NotFound(new { error = $"Ticket {id} not found" });
            }

            _tickets.Remove(ticket);

            return Ok(new { message = $"Ticket {id} deleted successfully" });
        }
    }

    // Helper model for PATCH updates
    public class TicketUpdateModel
    {
        public string? Status { get; set; }
        public string? AssignedTo { get; set; }
        public string? Resolution { get; set; }
    }
}