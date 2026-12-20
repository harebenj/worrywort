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

  test "syncs completed_at and resolution_type when status changes" do
    worry = @user.worries.create!(content: "Call dentist")
    assert_nil worry.completed_at
    assert_nil worry.resolution_type

    worry.update!(status: "completed")
    assert_not_nil worry.completed_at
    assert_equal "resolved", worry.resolution_type

    worry.update!(status: "pending")
    assert_nil worry.completed_at
    assert_nil worry.resolution_type

    worry.update!(status: "completed", resolution_type: "faded")
    assert_equal "faded", worry.resolution_type

    worry.resolution_type = "invalid"
    assert_not worry.valid?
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

    worry.action_type = nil
    worry.initial_intensity = 8
    worry.review_intensity = 3
    assert worry.valid?

    worry.initial_intensity = 0
    assert_not worry.valid?

    worry.initial_intensity = 11
    assert_not worry.valid?
  end

  test "restricts deleting parent with sub-worries and orphans pending sub-worries on completion" do
    parent = @user.worries.create!(content: "I'm not good enough")
    open_child = @user.worries.create!(content: "Practice self-compassion", parent: parent, scheduled_for: Date.new(2026, 12, 14))
    done_child = @user.worries.create!(content: "Journal wins", parent: parent, status: "completed")

    # Cannot assign self or circular parent
    assert_not parent.update(parent: parent)
    assert_not parent.update(parent: open_child)
    parent.reload

    # Cannot link to another user's worry
    other_worry = @other_user.worries.create!(content: "Private worry")
    cross_child = @user.worries.new(content: "Cross", parent: other_worry)
    assert_not cross_child.valid?

    # Cannot delete parent while sub-worries exist
    assert_not parent.destroy
    assert parent.errors[:base].present?

    # Completing parent orphans open sub-worry while keeping completed child linked
    parent.update!(status: "completed")
    assert_nil open_child.reload.parent_id
    assert_equal parent.id, done_child.reload.parent_id

    # Still cannot delete parent while completed child remains
    assert_not parent.destroy

    # Deleting remaining child allows deleting parent
    done_child.destroy!
    assert parent.destroy
  end
end
