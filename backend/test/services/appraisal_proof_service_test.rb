require "test_helper"

class AppraisalProofServiceTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(
      name: "Test User",
      email: "proof_service@example.com",
      password: "password123"
    )
    @other_user = User.create!(
      name: "Other User",
      email: "other_proof_service@example.com",
      password: "password123"
    )
    @current = @user.appraisals.create!(
      situation: "Teammate looked stressed about an upcoming review",
      automatic_appraisal: "I should take over their slides so nothing goes wrong",
      emotion: "Guilt",
      initial_intensity: 8
    )
    @past_worry = @user.worries.create!(
      content: "Worried friend would be upset if I said no to moving help",
      status: "completed",
      resolution_type: "faded",
      notes: "Said I couldn't lift all day, offered dinner later, friendship stayed fine",
      initial_intensity: 8,
      review_intensity: 2,
      completed_at: 4.days.ago
    )
    @past_appraisal = @user.appraisals.create!(
      situation: "Friend sighed about tax paperwork",
      automatic_appraisal: "Because I know taxes, I must offer to do it",
      emotion: "Obligation",
      status: "completed",
      classification: "opinion",
      reappraisal: "Being helpful doesn't mean taking ownership of someone else's errand.",
      coping_statement: "Even if they feel stressed for an afternoon, they can handle it.",
      initial_intensity: 7,
      review_intensity: 2,
      completed_at: 2.days.ago
    )
    @foreign_worry = @other_user.worries.create!(
      content: "Foreign completed worry",
      status: "completed",
      completed_at: 1.day.ago
    )
  end

  test "returns empty matches immediately when user has no completed worries or appraisals" do
    fresh = User.create!(
      name: "Fresh User",
      email: "fresh_proof@example.com",
      password: "password123"
    )
    appraisal = fresh.appraisals.create!(
      situation: "Short deadline",
      automatic_appraisal: "I must fix everything",
      emotion: "Anxiety"
    )

    assert_equal({ matches: [], checked_count: 0 }, AppraisalProofService.find_for(appraisal))
  end

  test "build_candidates includes user's completed worries and appraisals while excluding current and foreign" do
    candidates = AppraisalProofService.build_candidates(@current)
    refs = candidates.map { |c| c[:ref] }

    assert_includes refs, "worry:#{@past_worry.id}"
    assert_includes refs, "appraisal:#{@past_appraisal.id}"
    assert_not_includes refs, "appraisal:#{@current.id}"
    assert_not_includes refs, "worry:#{@foreign_worry.id}"
  end

  test "extract_matches avoids id collisions via ref, deduplicates, and hydrates Postgres fields" do
    candidates = AppraisalProofService.build_candidates(@current)
    parsed = {
      "matches" => [
        { "ref" => "worry:#{@past_worry.id}", "reason" => "Setting a boundary didn't harm the friendship." },
        { "ref" => "appraisal:#{@past_appraisal.id}", "reason" => "Similar responsibility belief shifted from 7 to 2." },
        { "ref" => "appraisal:#{@past_appraisal.id}", "reason" => "Duplicate ref ignored" },
        { "ref" => "worry:#{@foreign_worry.id}", "reason" => "Foreign record ignored" },
        { "ref" => "worry:999999", "reason" => "Missing record ignored" }
      ]
    }

    matches = AppraisalProofService.extract_matches(parsed, candidates)
    assert_equal 2, matches.length

    worry_match, appraisal_match = matches
    assert_equal "worry", worry_match[:source_type]
    assert_equal @past_worry.id, worry_match[:id]
    assert_equal "Faded on its own", worry_match[:resolution_label]
    assert_equal 8, worry_match[:initial_intensity]
    assert_equal 2, worry_match[:review_intensity]

    assert_equal "appraisal", appraisal_match[:source_type]
    assert_equal @past_appraisal.id, appraisal_match[:id]
    assert_equal "Opinion · Reappraised", appraisal_match[:resolution_label]
    assert_includes appraisal_match[:notes], "Being helpful doesn't mean taking ownership"
    assert_includes appraisal_match[:notes], "Even if they feel stressed"
  end
end
