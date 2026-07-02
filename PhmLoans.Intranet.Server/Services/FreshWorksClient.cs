namespace PhmLoans.Intranet.Server.Services
{
    using Microsoft.Extensions.Caching.Memory;
    using System.Net.Http.Headers;
    using System.Text;
    using System.Text.Json;
    using System.Text.Json.Serialization;
    using System.Web;

    public class FreshWorksClient
    {
        private readonly HttpClient _httpClient;
        private readonly string _apiKey;
        private readonly string _domain;
        private readonly IMemoryCache _cache;
        private readonly ILogger<FreshWorksClient> _logger;
        private const string REQUESTOR_CACHE_KEY_PREFIX = "FreshService_Requestor_";
        private const string REQUESTOR_BY_ID_CACHE_KEY_PREFIX = "FreshService_RequestorById_";

        public FreshWorksClient(HttpClient httpClient, IConfiguration configuration, IMemoryCache cache, ILogger<FreshWorksClient> logger)
        {
            _httpClient = httpClient;
            _apiKey = configuration["FreshWorks:ApiKey"] ?? "fL3hSXF4gNsSqFizvxai";
            _domain = configuration["FreshWorks:Domain"] ?? throw new ArgumentException("FreshWorks:Domain must be configured");
            _cache = cache;
            _logger = logger;

            // Set up Basic Authentication (apikey:X format)
            var authBytes = Encoding.ASCII.GetBytes($"{_apiKey}:X");
            var authHeader = Convert.ToBase64String(authBytes);
            _httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", authHeader);
            _httpClient.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
            _httpClient.BaseAddress = new Uri($"https://{_domain}/api/v2/");
        }

        /// <summary>
        /// Gets the requestor ID for a given email address by querying FreshService API
        /// </summary>
        private async Task<long?> GetRequestorIdByEmailAsync(string email, CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(email))
            {
                _logger.LogWarning("Email is null or empty");
                return null;
            }

            // Create cache key for this specific email
            var cacheKey = $"{REQUESTOR_CACHE_KEY_PREFIX}{email.ToLowerInvariant()}";

            // Try to get from cache
            if (_cache.TryGetValue<long>(cacheKey, out var cachedRequestorId))
            {
                _logger.LogDebug("Requestor ID {RequestorId} found in cache for email {Email}", cachedRequestorId, email);
                return cachedRequestorId;
            }

            try
            {
                // Build the query string - primary_email:'email@domain.com'
                var query = $"primary_email:'{email}'";
                var encodedQuery = HttpUtility.UrlEncode(query);
                var url = $"requesters?query=\"{encodedQuery}\"";

                _logger.LogInformation("Querying FreshService for requestor with email: {Email}", email);
                _logger.LogDebug("Request URL: {Url}", url);

                var response = await _httpClient.GetAsync(url, cancellationToken);
                var content = await response.Content.ReadAsStringAsync(cancellationToken);

                _logger.LogDebug("Requestor API Response: {Content}", content.Length > 500 ? content.Substring(0, 500) + "..." : content);

                response.EnsureSuccessStatusCode();

                var jsonOptions = new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                    PropertyNameCaseInsensitive = true
                };

                var requestorsResponse = JsonSerializer.Deserialize<FreshServiceRequestorsResponse>(content, jsonOptions);

                if (requestorsResponse?.Requesters != null && requestorsResponse.Requesters.Count > 0)
                {
                    var requestor = requestorsResponse.Requesters.FirstOrDefault();
                    if (requestor != null)
                    {
                        _logger.LogInformation("Found requestor {RequestorId} for email {Email}", requestor.Id, email);

                        // Cache for 24 hours
                        var cacheOptions = new MemoryCacheEntryOptions
                        {
                            AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(24)
                        };
                        _cache.Set(cacheKey, requestor.Id, cacheOptions);

                        return requestor.Id;
                    }
                }

                _logger.LogWarning("No requestor found for email: {Email}", email);
                return null;
            }
            catch (JsonException ex)
            {
                _logger.LogError(ex, "Failed to deserialize requestor response for email {Email}", email);
                throw new Exception($"Failed to deserialize requestor from FreshService: {ex.Message}", ex);
            }
            catch (HttpRequestException ex)
            {
                _logger.LogError(ex, "Failed to query requestor from FreshService for email {Email}", email);
                throw new Exception($"Failed to query requestor from FreshService: {ex.Message}", ex);
            }
        }

        /// <summary>
        /// Gets requestor details by ID from FreshService API
        /// </summary>
        private async Task<FreshServiceRequestor?> GetRequestorByIdAsync(long requestorId, CancellationToken cancellationToken = default)
        {
            // Create cache key for this specific requestor ID
            var cacheKey = $"{REQUESTOR_BY_ID_CACHE_KEY_PREFIX}{requestorId}";

            // Try to get from cache
            if (_cache.TryGetValue<FreshServiceRequestor>(cacheKey, out var cachedRequestor))
            {
                _logger.LogDebug("Requestor details found in cache for ID {RequestorId}", requestorId);
                return cachedRequestor;
            }

            try
            {
                var url = $"requesters/{requestorId}";

                _logger.LogInformation("Fetching requestor details for ID: {RequestorId}", requestorId);
                _logger.LogDebug("Request URL: {Url}", url);

                var response = await _httpClient.GetAsync(url, cancellationToken);
                var content = await response.Content.ReadAsStringAsync(cancellationToken);

                _logger.LogDebug("Requestor details API Response: {Content}", content.Length > 500 ? content.Substring(0, 500) + "..." : content);

                response.EnsureSuccessStatusCode();

                var jsonOptions = new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                    PropertyNameCaseInsensitive = true
                };

                var requestorResponse = JsonSerializer.Deserialize<GetRequestorDetailsResponse>(content, jsonOptions);

                if (requestorResponse?.Requester != null)
                {
                    _logger.LogInformation("Found requestor details for ID {RequestorId}: {Email}", requestorId, requestorResponse.Requester.Primary_Email);

                    // Cache for 24 hours
                    var cacheOptions = new MemoryCacheEntryOptions
                    {
                        AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(24)
                    };
                    _cache.Set(cacheKey, requestorResponse.Requester, cacheOptions);

                    return requestorResponse.Requester;
                }

                _logger.LogWarning("No requestor details found for ID: {RequestorId}", requestorId);
                return null;
            }
            catch (JsonException ex)
            {
                _logger.LogError(ex, "Failed to deserialize requestor details response for ID {RequestorId}", requestorId);
                throw new Exception($"Failed to deserialize requestor details from FreshService: {ex.Message}", ex);
            }
            catch (HttpRequestException ex)
            {
                _logger.LogError(ex, "Failed to fetch requestor details from FreshService for ID {RequestorId}", requestorId);
                throw new Exception($"Failed to fetch requestor details from FreshService: {ex.Message}", ex);
            }
        }

        /// <summary>
        /// Gets a list of tickets from FreshService filtered by requestor email and excluding closed tickets
        /// </summary>
        /// <param name="requestorEmail">Email of the requestor</param>
        /// <param name="perPage">Number of results per page (max 100)</param>
        /// <param name="page">Page number</param>
        /// <returns>List of tickets</returns>
        public async Task<FreshServiceTicketsResponse?> GetTicketsAsync(string requestorEmail, int perPage = 100, int page = 1, CancellationToken cancellationToken = default)
        {
            try
            {
                // Get the requestor ID from email
                var requestorId = await GetRequestorIdByEmailAsync(requestorEmail, cancellationToken);
                var filterQuery = string.Empty;
                if (!requestorId.HasValue)
                {
                    _logger.LogWarning("No requestor found for email {Email}, returning empty ticket list", requestorEmail);
                    filterQuery = $"(status:2 OR status:3)";
                }
                else
                {
                    filterQuery = $"requester_id:{requestorId.Value} AND (status:2 OR status:3)";
                }

                // URL encode the query
                var encodedQuery = HttpUtility.UrlEncode(filterQuery);

                // Build the URL using the filter endpoint
                var url = $"tickets/filter?query=\"{encodedQuery}\"&per_page={perPage}&page={page}";

                _logger.LogInformation("Filtering tickets for requestor {Email} (ID: {Id})", requestorEmail, requestorId);
                _logger.LogDebug("Filter query: {Query}", filterQuery);
                _logger.LogDebug("Request URL: {Url}", url);

                var response = await _httpClient.GetAsync(url, cancellationToken);
                var content = await response.Content.ReadAsStringAsync(cancellationToken);

                _logger.LogDebug("Tickets API Response: {Content}", content.Length > 500 ? content.Substring(0, 500) + "..." : content);

                response.EnsureSuccessStatusCode();

                var jsonOptions = new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                    PropertyNameCaseInsensitive = true
                };
                var result = JsonSerializer.Deserialize<FreshServiceTicketsResponse>(content, jsonOptions);

                _logger.LogInformation("Retrieved {Count} open/pending tickets for requestor {Email} (ID: {Id})",
                    result?.Tickets?.Count ?? 0, requestorEmail, requestorId);

                return result;
            }
            catch (HttpRequestException ex)
            {
                _logger.LogError(ex, "Failed to retrieve tickets from FreshService for email {Email}", requestorEmail);
                throw new Exception($"Failed to retrieve tickets from FreshService: {ex.Message}", ex);
            }
            catch (JsonException ex)
            {
                _logger.LogError(ex, "Failed to deserialize tickets response for email {Email}", requestorEmail);
                throw new Exception($"Failed to deserialize tickets from FreshService: {ex.Message}", ex);
            }
        }

        /// <summary>
        /// Gets details of a specific ticket by ID along with requestor information
        /// </summary>
        /// <param name="ticketId">The ticket ID</param>
        /// <returns>Ticket details with requestor information</returns>
        public async Task<FreshServiceTicketWithRequestor?> GetTicketDetailsAsync(long ticketId, CancellationToken cancellationToken = default)
        {
            try
            {
                // Get ticket details
                var response = await _httpClient.GetAsync($"tickets/{ticketId}", cancellationToken);
                response.EnsureSuccessStatusCode();

                var content = await response.Content.ReadAsStringAsync(cancellationToken);

                var jsonOptions = new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                    PropertyNameCaseInsensitive = true
                };

                var ticketResponse = JsonSerializer.Deserialize<GetTicketDetailsResponse>(content, jsonOptions);

                if (ticketResponse?.Ticket == null)
                {
                    _logger.LogWarning("No ticket found for ID: {TicketId}", ticketId);
                    return null;
                }

                // Get requestor details if requester_id is present
                FreshServiceRequestor? requestor = null;
                if (ticketResponse.Ticket.Requester_Id.HasValue)
                {
                    try
                    {
                        requestor = await GetRequestorByIdAsync(ticketResponse.Ticket.Requester_Id.Value, cancellationToken);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogWarning(ex, "Failed to fetch requestor details for ticket {TicketId}, requestor ID {RequestorId}. Continuing without requestor info.", 
                            ticketId, ticketResponse.Ticket.Requester_Id.Value);
                        // Continue without requestor info rather than failing completely
                    }
                }

                return new FreshServiceTicketWithRequestor
                {
                    Ticket = ticketResponse.Ticket,
                    Requester = requestor
                };
            }
            catch (HttpRequestException ex)
            {
                _logger.LogError(ex, "Failed to retrieve ticket details from FreshService for ticket {TicketId}", ticketId);
                throw new Exception($"Failed to retrieve ticket details from FreshService: {ex.Message}", ex);
            }
            catch (JsonException ex)
            {
                _logger.LogError(ex, "Failed to deserialize ticket details for ticket {TicketId}", ticketId);
                throw new Exception($"Failed to deserialize ticket details from FreshService: {ex.Message}", ex);
            }
        }

        /// <summary>
        /// Creates a new ticket in FreshService
        /// </summary>
        /// <param name="request">Ticket creation request</param>
        /// <returns>Created ticket</returns>
        public async Task<FreshServiceTicket?> CreateTicketAsync(CreateTicketRequest request, CancellationToken cancellationToken = default)
        {
            try
            {
                var jsonOptions = new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
                };
                request.Assigned_To_Id = 10003426104;
                var jsonContent = JsonSerializer.Serialize(request, jsonOptions);
                var content = new StringContent(jsonContent, Encoding.UTF8, "application/json");

                var response = await _httpClient.PostAsync("tickets", content, cancellationToken);
                response.EnsureSuccessStatusCode();

                var responseContent = await response.Content.ReadAsStringAsync(cancellationToken);
                var ticketResponse = JsonSerializer.Deserialize<CreateTicketResponse>(responseContent, new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
                    PropertyNameCaseInsensitive = true
                });

                return ticketResponse?.Ticket;
            }
            catch (HttpRequestException ex)
            {
                _logger.LogError(ex, "Failed to create ticket in FreshService");
                throw new Exception($"Failed to create ticket in FreshService: {ex.Message}", ex);
            }
        }
    }

    // Requestor models
    public class FreshServiceRequestorsResponse
    {
        public List<FreshServiceRequestor> Requesters { get; set; } = new();
    }

    public class GetRequestorDetailsResponse
    {
        public FreshServiceRequestor Requester { get; set; } = new();
    }

    public class FreshServiceRequestor
    {
        public long Id { get; set; }
        public bool Active { get; set; }
        public string? Address { get; set; }
        public string? Background_Information { get; set; }
        public bool Can_See_All_Changes_From_Associated_Departments { get; set; }
        public bool Can_See_All_Tickets_From_Associated_Departments { get; set; }
        public DateTime Created_At { get; set; }
        public Dictionary<string, object?>? Custom_Fields { get; set; }
        public List<long> Department_Ids { get; set; } = new();
        public List<string>? Department_Names { get; set; }
        public string? External_Id { get; set; }
        public string? First_Name { get; set; }
        public bool Has_Logged_In { get; set; }
        public bool Is_Agent { get; set; }
        public string? Job_Title { get; set; }
        public string Language { get; set; } = string.Empty;
        public string? Last_Name { get; set; }
        public long? Location_Id { get; set; }
        public string? Location_Name { get; set; }
        public string? Mobile_Phone_Number { get; set; }
        public string Primary_Email { get; set; } = string.Empty;
        public long? Reporting_Manager_Id { get; set; }
        public List<string> Secondary_Emails { get; set; } = new();
        public string Time_Format { get; set; } = string.Empty;
        public string Time_Zone { get; set; } = string.Empty;
        public DateTime Updated_At { get; set; }
        public bool Vip_User { get; set; }
        public string? Work_Phone_Number { get; set; }
        public long? Work_Schedule_Id { get; set; }
    }

    // Request model for creating a ticket
    public class CreateTicketRequest
    {
        public int Group_Id { get; set; }
        public long Assigned_To_Id { get; set; }
        public string Description { get; set; } = string.Empty;
        public string Subject { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public int Priority { get; set; } = 1;
        public int Status { get; set; } = 2;
        public List<string>? Cc_Emails { get; set; }
        public Dictionary<string, object>? Custom_Fields { get; set; }
        public long? Workspace_Id { get; set; }
    }

    // Response wrapper for ticket creation
    public class CreateTicketResponse
    {
        public FreshServiceTicket Ticket { get; set; } = new();
    }

    // Response wrapper for getting ticket details
    public class GetTicketDetailsResponse
    {
        public FreshServiceTicket Ticket { get; set; } = new();
    }

    // Combined response with ticket and requestor information
    public class FreshServiceTicketWithRequestor
    {
        public FreshServiceTicket Ticket { get; set; } = new();
        public FreshServiceRequestor? Requester { get; set; }
    }

    // Response models for FreshService API
    public class FreshServiceTicketsResponse
    {
        public List<FreshServiceTicket> Tickets { get; set; } = new();
    }

    public class FreshServiceTicket
    {
        public long Id { get; set; }
        public string Subject { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Description_Text { get; set; } = string.Empty;
        public int Status { get; set; }
        public int Priority { get; set; }
        public string Type { get; set; } = string.Empty;
        public int Source { get; set; }
        public long? Requester_Id { get; set; }
        public long? Requested_For_Id { get; set; }
        public long? Responder_Id { get; set; }
        public long? Group_Id { get; set; }
        public long? Department_Id { get; set; }
        public long? Sla_Policy_Id { get; set; }
        public List<string> Cc_Emails { get; set; } = new();
        public List<string> Fwd_Emails { get; set; } = new();
        public List<string> Reply_Cc_Emails { get; set; } = new();
        public List<string>? To_Emails { get; set; }
        public bool Fr_Escalated { get; set; }
        public bool Is_Escalated { get; set; }
        public bool Spam { get; set; }
        public bool Deleted { get; set; }
        public long? Email_Config_Id { get; set; }
        public DateTime? Due_By { get; set; }
        public DateTime? Fr_Due_By { get; set; }
        public DateTime Created_At { get; set; }
        public DateTime Updated_At { get; set; }
        public int? Urgency { get; set; }
        public int? Impact { get; set; }
        public string? Category { get; set; }
        public string? Sub_Category { get; set; }
        public string? Item_Category { get; set; }
        public Dictionary<string, object?>? Custom_Fields { get; set; }
        public long? Workspace_Id { get; set; }
        public List<string> Tags { get; set; } = new();
        public string? Resolution_Notes { get; set; }
        public string? Resolution_Notes_Html { get; set; }
        public List<TicketAttachment>? Attachments { get; set; }
        public bool? Created_Within_Business_Hours { get; set; }
        public int? Approval_Status { get; set; }
        public string? Approval_Status_Name { get; set; }
    }

    public class TicketAttachment
    {
        public string Content_Type { get; set; } = string.Empty;
        public long Size { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Attachment_Url { get; set; } = string.Empty;
        public DateTime Created_At { get; set; }
        public DateTime Updated_At { get; set; }
    }
}