using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CalendarAPI.Models
{
    [Table("users")]
    public class User
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("name")]
        public string Name { get; set; }

        [Column("phone_number")]
        public string PhoneNumber { get; set; }
    }

    [Table("appointment")]
    public class Appointment
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("name")]
        public string Name { get; set; }

        [Column("location")]
        public string Location { get; set; }

        // --- Bắt đầu phần thay đổi ---
        [Column("start_time")]
        public DateTime StartTime { get; set; }

        [Column("end_time")]
        public DateTime EndTime { get; set; }
        // --- Kết thúc phần thay đổi ---

        [Column("type_appointment")]
        public string TypeAppointment { get; set; }
    }

    [Table("take")]
    public class Take
    {
        [Column("user_id")]
        public int UserId { get; set; }

        [Column("appointment_id")]
        public int AppointmentId { get; set; }
    }

    // DTOs dùng để nhận dữ liệu từ Frontend gửi lên
    public class LoginDto
    {
        public string Name { get; set; }
        public string Phone { get; set; }
    }
    public class AppointmentDto
    {
        public string Name { get; set; }
        public string Location { get; set; }
        public string Start { get; set; } // Chuỗi ngày giờ từ FE, vd: "2026-04-30T08:00"
        public string End { get; set; }
        public bool IsGroupMeeting { get; set; }

        // Cần truyền thêm ID của user đang đăng nhập để map vào bảng Take
        public int UserId { get; set; }
        public string ReminderValue { get; set; }
    }
    [Table("reminder")]
    public class Reminder
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Column("title")]
        public string Title { get; set; }
    }

    [Table("take_rmd")]
    public class TakeRmd
    {
        [Column("appointment_id")]
        public int AppointmentId { get; set; }

        [Column("reminder_id")]
        public int ReminderId { get; set; }
    }
}