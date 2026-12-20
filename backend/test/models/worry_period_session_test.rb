require "test_helper"

class WorryPeriodSessionTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(
      name: "Session Tester",
      email: "session_model_test@example.com",
      password: "password123"
    )
  end

  test "validates counts, duration, and grounding_activity" do
    session = @user.worry_period_sessions.new(
      session_date: Date.new(2026, 12, 20),
      duration_minutes: 30,
      resolved_count: 2,
      faded_count: 1,
      broken_down_count: 1,
      grounding_activity: "walk",
      completed_at: Time.current
    )
    assert session.valid?

    session.grounding_activity = nil
    assert session.valid?

    session.grounding_activity = "unknown_activity"
    assert_not session.valid?

    session.grounding_activity = "breathe"
    session.resolved_count = -1
    assert_not session.valid?
  end
end
