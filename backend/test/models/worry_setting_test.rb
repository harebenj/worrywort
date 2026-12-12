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
  end

  test "validates time format and duration bounds" do
    setting = @user.settings_record

    assert setting.update(worry_time: "09:15", worry_duration_minutes: 45)
    assert_not setting.update(worry_time: "25:00")
    assert_not setting.update(worry_time: "6pm")
    assert_not setting.update(worry_time: "18:00", worry_duration_minutes: 0)
    assert_not setting.update(worry_time: "18:00", worry_duration_minutes: 200)
  end
end
