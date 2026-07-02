
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace PhmLoans.Intranet.Server.Handler
{
    using Microsoft.IdentityModel.Tokens;
    using System.IdentityModel.Tokens.Jwt;
    using System.Security.Claims;

    public class JWTTokenHandler
    {
        private readonly string _tenantId;
        private readonly string _appId;
        private readonly string _clientSecret;
        private readonly TokenValidationParameters _validationParameters;

        public JWTTokenHandler(IConfiguration configuration)
        {
            // Read from secrets.json via configuration
            _tenantId = configuration["AzureAdCredentials:TenantID"];
            _appId = configuration["AzureAdCredentials:AppID"];
            _clientSecret = configuration["AzureAdCredentials:ClientSecret"];

            // Build validation parameters
            _validationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                // Support both v1.0 and v2.0 issuers
                ValidIssuers = new[]
                {
                    $"https://sts.windows.net/{_tenantId}/",
                    $"https://login.microsoftonline.com/{_tenantId}/v2.0"
                },
                ValidateAudience = true,
                ValidAudiences = new[] { _appId, $"api://{_appId}" },
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                // For Azure AD, use the metadata endpoint for signing keys
                IssuerSigningKeyResolver = (token, securityToken, kid, parameters) =>
                {
                    // Use v2.0 endpoint for metadata (it works for both v1 and v2 tokens)
                    var configManager = new Microsoft.IdentityModel.Protocols.ConfigurationManager<Microsoft.IdentityModel.Protocols.OpenIdConnect.OpenIdConnectConfiguration>(
                        $"https://login.microsoftonline.com/{_tenantId}/v2.0/.well-known/openid-configuration",
                        new Microsoft.IdentityModel.Protocols.OpenIdConnect.OpenIdConnectConfigurationRetriever());
                    var openIdConfig = configManager.GetConfigurationAsync().Result;
                    return openIdConfig.SigningKeys;
                }
            };
        }

        public ClaimsPrincipal? ValidateToken(string token, out SecurityToken validatedToken)
        {
            var handler = new JwtSecurityTokenHandler();
            try
            {
                var principal = handler.ValidateToken(token, _validationParameters, out validatedToken);
                return principal;
            }
            catch (Exception ex)
            {
                // Log the exception for debugging
                Console.WriteLine($"Token validation failed: {ex.Message}");
                validatedToken = null!;
                return null;
            }
        }
    }
}