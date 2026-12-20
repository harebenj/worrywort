require "test_helper"

class AppraisalTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(
      name: "Test User",
      email: "appraisal_model@example.com",
      password: "password123"
    )
    @other_user = User.create!(
      name: "Other User",
      email: "other_appraisal_model@example.com",
      password: "password123"
    )
  end

  test "validates required fields, intensity bounds, and enums" do
    appraisal = @user.appraisals.new(
      situation: "  Friend mentioned feeling overwhelmed  ",
      automatic_appraisal: "  I have to fix this for them  ",
      emotion: " Guilt ",
      initial_intensity: 8
    )
    assert appraisal.valid?
    assert_equal "Friend mentioned feeling overwhelmed", appraisal.situation
    assert_equal "I have to fix this for them", appraisal.automatic_appraisal
    assert_equal "Guilt", appraisal.emotion
    assert_equal "pending", appraisal.status

    appraisal.initial_intensity = 11
    assert_not appraisal.valid?

    appraisal.initial_intensity = 8
    appraisal.classification = "invalid"
    assert_not appraisal.valid?
  end

  test "syncs completed_at and clears fact_response when switched to opinion" do
    appraisal = @user.appraisals.create!(
      situation: "Missed a casual text",
      automatic_appraisal: "They think I'm rude",
      emotion: "Anxiety"
    )
    assert_nil appraisal.completed_at

    appraisal.update!(
      classification: "fact",
      fact_response: "problem_solve",
      status: "completed",
      reappraisal: "Send a quick reply"
    )
    assert_not_nil appraisal.completed_at
    assert_equal "problem_solve", appraisal.fact_response

    appraisal.update!(
      classification: "opinion",
      reappraisal: "No evidence they feel that way",
      status: "pending"
    )
    assert_nil appraisal.completed_at
    assert_nil appraisal.fact_response
  end

  test "prevents linking a worry belonging to another user" do
    foreign_worry = @other_user.worries.create!(content: "Foreign worry")
    appraisal = @user.appraisals.new(
      situation: "Work deadline",
      automatic_appraisal: "Everything falls on me",
      emotion: "Overwhelm",
      linked_worry: foreign_worry
    )
    assert_not appraisal.valid?
    assert appraisal.errors[:linked_worry_id].present?
  end
end
