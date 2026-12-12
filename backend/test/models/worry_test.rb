require "test_helper"

class WorryTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(
      name: "Tester",
      email: "worry_test@example.com",
      password: "password123"
    )
  end

  test "requires content and defaults to pending" do
    worry = @user.worries.new(content: "Finish tax paperwork")
    assert worry.valid?
    assert_equal "pending", worry.status
    assert_nil worry.completed_at

    invalid = @user.worries.new(content: "   ")
    assert_not invalid.valid?
  end

  test "syncs completed_at when status changes" do
    worry = @user.worries.create!(content: "Call dentist")
    assert_nil worry.completed_at

    worry.update!(status: "completed")
    assert_not_nil worry.completed_at

    worry.update!(status: "pending")
    assert_nil worry.completed_at
  end

  test "validates optional future category values" do
    worry = @user.worries.new(content: "Check schedule", category: "actionable")
    assert worry.valid?

    worry.category = "non_actionable"
    assert worry.valid?

    worry.category = "invalid_category"
    assert_not worry.valid?
  end
end
