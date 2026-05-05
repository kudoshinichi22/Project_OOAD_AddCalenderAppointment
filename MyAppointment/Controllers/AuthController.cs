using CalendarAPI.Data;
using CalendarAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CalendarAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AuthController(AppDbContext context)
        {
            _context = context;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u =>
                u.PhoneNumber == request.Phone && u.Name.ToLower() == request.Name.ToLower());

            if (user == null) return BadRequest(new { message = "Sai Họ tên hoặc Số điện thoại!" });

            return Ok(user);
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] LoginDto request)
        {
            var exist = await _context.Users.AnyAsync(u => u.PhoneNumber == request.Phone);
            if (exist) return BadRequest(new { message = "Số điện thoại này đã được đăng ký!" });

            var newUser = new User { Name = request.Name, PhoneNumber = request.Phone };
            _context.Users.Add(newUser);
            await _context.SaveChangesAsync();

            return Ok(newUser);
        }
    }
}