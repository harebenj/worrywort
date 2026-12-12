require "test_helper"

class WorryTest < ActiveSupport::TestCase
  test "requires content and defaults to pending" do
    worry = Worry.new(content: "Finish tax paperwork")
    assert worry.valid?
    assert_equal "pending", worry.status
    assert_nil worry.completed_at

    invalid = Worry.new(content: "   ")
    assert_not invalid.valid?
  end

  test "syncs completed_at when status changes" do
    worry = Worry.create!(content: "Call dentist")
    assert_nil worry.completed_at

    worry.update!(status: "completed")
    assert_not_nil worry.completed_at

    worry.update!(status: "pending")
    assert_nil worry.completed_at
  end

  test "validates optional future category values" do
    worry = Worry.new(content: "Check schedule", category: "actionable")
    assert worry.valid?

    worry.category = "non_actionable"
    assert worry.valid?

    worry.category = "invalid_category"
    assert_not worry.valid?
  end
end
