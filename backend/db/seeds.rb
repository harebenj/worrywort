admin_email = ENV["INITIAL_ADMIN_EMAIL"]
admin_password = ENV["INITIAL_ADMIN_PASSWORD"]

if admin_email.present? && admin_password.present?
  admin = User.find_or_create_by!(email: admin_email) do |user|
    user.name = ENV.fetch("INITIAL_ADMIN_NAME", "Admin User")
    user.admin = true
    user.password = admin_password
  end

  admin.settings_record
else
  puts "Skipping admin seed: set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD to create an initial admin user."
end
