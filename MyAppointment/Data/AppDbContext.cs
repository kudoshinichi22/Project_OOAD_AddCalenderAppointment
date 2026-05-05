using CalendarAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace CalendarAPI.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<User> Users { get; set; }
        public DbSet<Appointment> Appointments { get; set; }
        public DbSet<Take> Takes { get; set; }
        public DbSet<Reminder> Reminders { get; set; }
        public DbSet<TakeRmd> TakeRmds { get; set; }
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Định nghĩa khóa chính kép cho bảng Take
            modelBuilder.Entity<Take>().HasKey(t => new { t.UserId, t.AppointmentId });
            modelBuilder.Entity<TakeRmd>().HasKey(tr => new { tr.AppointmentId, tr.ReminderId });
        }
    }
}