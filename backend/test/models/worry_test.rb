require "test_helper"

class WorryTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(
      name: "Tester",
      email: "worry_test@example.com",
      password: "password123"
    )
    @other_user = User.create!(
      name: "Other",
      email: "worry_other@example.com",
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

  test "validates optional future category and action_type values" do
    worry = @user.worries.new(content: "Check schedule", category: "actionable", action_type: "checkbox")
    assert worry.valid?

    worry.category = "non_actionable"
    worry.action_type = "calendar_event"
    assert worry.valid?

    worry.category = "invalid_category"
    assert_not worry.valid?

    worry.category = nil
    worry.action_type = "invalid_action"
    assert_not worry.valid?
  end

  test "supports sub_worries and prevents cycles or cross-user parents" do
    parent = @user.worries.create!(content: "Wedding prep")
    child = @user.worries.create!(content: "Book florist", parent: parent, scheduled_for: Date.new(2026, 12, 14))
    assert child.valid?
    assert_equal [ child ], parent.sub_worries.to_a

    # Cannot assign self or circular parent
    assert_not parent.update(parent: parent)
    assert_not parent.update(parent: child)

    # Cannot link to another user's worry
    other_worry = @other_user.worries.create!(content: "Private worry")
    cross_child = @user.worries.new(content: "Cross", parent: other_worry)
    assert_not cross_child.valid?

    # Destroying parent cascades sub-worries
    parent.destroy!
    assert_nil Worry.find_by(id: child.id)
  end
end
