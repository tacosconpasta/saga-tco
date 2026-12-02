using Microsoft.AspNetCore.Mvc;

namespace SagaAPI.Controllers;

[ApiController]
[Route("/")]
public class IndexController : ControllerBase
{
    // GET /
    [HttpGet]
    public IActionResult Get()
    {
        return Ok("SAGA TCO API");
    }
}
