require "test_helper"

class WorrySettingTest < ActiveSupport::TestCase
  test "current creates default settings of 18:00 and 30 minutes" do
    WorrySetting.delete_all

    setting = WorrySetting.current
    assert_equal "18:00", setting.worry_time
    assert_equal 30, setting.worry_duration_minutes
  end

  test "validates time format and duration bounds" do
    setting = WorrySetting.current

    assert setting.update(worry_time: "09:15", worry_duration_minutes: 45)
    assert_not setting.update(worry_time: "25:00")
    assert_not setting.update(worry_time: "6pm")
    assert_not setting.update(worry_time: "18:00", worry_duration_minutes: 0)
    assert_not setting.update(worry_time: "18:00", worry_duration_minutes: 200)
  end
end
