using CalendarAPI.Data;
using CalendarAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CalendarAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AppointmentController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AppointmentController(AppDbContext context)
        {
            _context = context;
        }

        // 1. LẤY DANH SÁCH LỊCH HẸN
        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetUserAppointments(int userId)
        {
            var appointments = await (from a in _context.Appointments
                                      join t in _context.Takes on a.Id equals t.AppointmentId
                                      // Dùng Left Join để lấy thông tin Reminder (nếu có)
                                      join tr in _context.TakeRmds on a.Id equals tr.AppointmentId into trGroup
                                      from tr in trGroup.DefaultIfEmpty()
                                      join r in _context.Reminders on tr.ReminderId equals r.Id into rGroup
                                      from r in rGroup.DefaultIfEmpty()
                                      where t.UserId == userId
                                      select new
                                      {
                                          id = a.Id.ToString(),
                                          name = a.Name,
                                          location = a.Location,
                                          start = a.StartTime.ToString("yyyy-MM-ddTHH:mm"),
                                          end = a.EndTime.ToString("yyyy-MM-ddTHH:mm"),
                                          isGroupMeeting = a.TypeAppointment == "Nhóm",
                                          // Trả về số phút dạng chuỗi ("15", "0", "1440") hoặc "none" cho FE
                                          reminderValue = r != null ? r.Title : "none"
                                      }).ToListAsync();

            return Ok(appointments);
        }

        // 2. TẠO LỊCH HẸN MỚI
        [HttpPost]
        public async Task<IActionResult> CreateAppointment([FromBody] AppointmentDto dto)
        {
            var newAppointment = new Appointment
            {
                Name = dto.Name,
                Location = dto.Location,
                StartTime = DateTime.Parse(dto.Start),
                EndTime = DateTime.Parse(dto.End),
                TypeAppointment = dto.IsGroupMeeting ? "Nhóm" : "Đơn"
            };

            _context.Appointments.Add(newAppointment);
            await _context.SaveChangesAsync();

            var takeRecord = new Take
            {
                UserId = dto.UserId,
                AppointmentId = newAppointment.Id
            };

            _context.Takes.Add(takeRecord);
            await _context.SaveChangesAsync();

            // Xử lý lưu Lời nhắc (Lưu trực tiếp con số, không format chữ)
            if (dto.ReminderValue != "none" && !string.IsNullOrEmpty(dto.ReminderValue))
            {
                var existingReminder = await _context.Reminders.FirstOrDefaultAsync(r => r.Title == dto.ReminderValue);

                if (existingReminder == null)
                {
                    existingReminder = new Reminder { Title = dto.ReminderValue };
                    _context.Reminders.Add(existingReminder);
                    await _context.SaveChangesAsync();
                }

                var takeRmdRecord = new TakeRmd
                {
                    AppointmentId = newAppointment.Id,
                    ReminderId = existingReminder.Id
                };
                _context.TakeRmds.Add(takeRmdRecord);
                await _context.SaveChangesAsync();
            }
            return Ok(new { message = "Thêm lịch hẹn thành công!", id = newAppointment.Id });
        }

        // 3. CẬP NHẬT LỊCH HẸN
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAppointment(int id, [FromBody] AppointmentDto dto)
        {
            var appointment = await _context.Appointments.FindAsync(id);
            if (appointment == null) return NotFound(new { message = "Không tìm thấy lịch hẹn!" });

            appointment.Name = dto.Name;
            appointment.Location = dto.Location;
            appointment.StartTime = DateTime.Parse(dto.Start);
            appointment.EndTime = DateTime.Parse(dto.End);
            appointment.TypeAppointment = dto.IsGroupMeeting ? "Nhóm" : "Đơn";

            _context.Appointments.Update(appointment);

            // Cập nhật Reminder: Xóa cấu hình cũ của lịch hẹn này
            var oldTakeRmds = _context.TakeRmds.Where(tr => tr.AppointmentId == id);
            _context.TakeRmds.RemoveRange(oldTakeRmds);
            await _context.SaveChangesAsync();

            // Thêm cấu hình Reminder mới (nếu có)
            if (dto.ReminderValue != "none" && !string.IsNullOrEmpty(dto.ReminderValue))
            {
                var existingReminder = await _context.Reminders.FirstOrDefaultAsync(r => r.Title == dto.ReminderValue);
                if (existingReminder == null)
                {
                    existingReminder = new Reminder { Title = dto.ReminderValue };
                    _context.Reminders.Add(existingReminder);
                    await _context.SaveChangesAsync();
                }

                _context.TakeRmds.Add(new TakeRmd { AppointmentId = id, ReminderId = existingReminder.Id });
            }

            await _context.SaveChangesAsync();

            return Ok(new { message = "Cập nhật thành công!" });
        }

        // 4. XÓA LỊCH HẸN
        // 4. XÓA LỊCH HẸN
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAppointment(int id)
        {
            var appointment = await _context.Appointments.FindAsync(id);
            if (appointment == null) return NotFound(new { message = "Không tìm thấy lịch hẹn!" });

            // 1. Dùng ToListAsync() để lấy dữ liệu thực tế và xóa các bảng phụ trước
            var takes = await _context.Takes.Where(t => t.AppointmentId == id).ToListAsync();
            if (takes.Any())
            {
                _context.Takes.RemoveRange(takes);
            }

            var takeRmds = await _context.TakeRmds.Where(tr => tr.AppointmentId == id).ToListAsync();
            if (takeRmds.Any())
            {
                _context.TakeRmds.RemoveRange(takeRmds);
            }

            // 2. LƯU THAY ĐỔI LẦN 1: Bắt buộc xóa xong các bảng liên kết (con)
            await _context.SaveChangesAsync();

            // 3. Sau đó mới xóa Appointment chính (cha)
            _context.Appointments.Remove(appointment);

            // 4. LƯU THAY ĐỔI LẦN 2
            await _context.SaveChangesAsync();

            return Ok(new { message = "Xóa lịch hẹn thành công!" });
        }
    }
}