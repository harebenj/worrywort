require "test_helper"

class WorrySettingTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(
      name: "Tester",
      email: "setting_test@example.com",
      password: "password123"
    )
  end

  test "creates default settings of 18:00 and 30 minutes per user" do
    setting = @user.settings_record
    assert_equal "18:00", setting.worry_time
    assert_equal 30, setting.worry_duration_minutes
    assert_equal "America/New_York", setting.timezone
    assert_equal true, setting.push_enabled
  end

  test "validates time format, duration bounds, and timezone" do
    setting = @user.settings_record

    assert setting.update(worry_time: "09:15", worry_duration_minutes: 45, timezone: "America/Los_Angeles")
    assert_not setting.update(worry_time: "25:00")
    assert_not setting.update(worry_time: "6pm")
    assert_not setting.update(worry_time: "18:00", worry_duration_minutes: 0)
    assert_not setting.update(worry_time: "18:00", worry_duration_minutes: 200)
    assert_not setting.update(worry_time: "18:00", worry_duration_minutes: 30, timezone: "Not/A_Zone")
  end

  test "due_for_notification? checks local window and last_notified_on" do
    setting = @user.settings_record
    setting.update!(worry_time: "18:00", worry_duration_minutes: 30, timezone: "America/New_York", push_enabled: true)

    tz = ActiveSupport::TimeZone["America/New_York"]
    before_window = tz.local(2026, 12, 12, 17, 59, 0)
    in_window = tz.local(2026, 12, 12, 18, 5, 0)
    after_window = tz.local(2026, 12, 12, 18, 30, 0)

    assert_not setting.due_for_notification?(before_window)
    assert setting.due_for_notification?(in_window)
    assert_not setting.due_for_notification?(after_window)

    setting.update!(last_notified_on: Date.new(2026, 12, 12))
    assert_not setting.due_for_notification?(in_window)

    next_day_window = tz.local(2026, 12, 13, 18, 0, 0)
    assert setting.due_for_notification?(next_day_window)

    setting.update!(push_enabled: false)
    assert_not setting.due_for_notification?(next_day_window)
  end
end
