require "test_helper"

class UserTest < ActiveSupport::TestCase
  test "normalizes email and validates fields" do
    user = User.create!(
      name: "Admin User",
      email: "  Admin@Example.COM ",
      password: "password123",
      admin: true
    )

    assert_equal "admin@example.com", user.email
    assert user.admin?

    duplicate = User.new(
      name: "Other",
      email: "admin@example.com",
      password: "password123"
    )
    assert_not duplicate.valid?
  end

  test "settings_record creates default per-user settings" do
    user = User.create!(
      name: "Tester",
      email: "tester@example.com",
      password: "password123"
    )

    settings = user.settings_record
    assert_equal "18:00", settings.worry_time
    assert_equal 30, settings.worry_duration_minutes
    assert_equal user.id, settings.user_id
  end
end
