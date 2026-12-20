require "test_helper"

class PastPerspectivesServiceTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(
      name: "Test User",
      email: "past_perspectives@example.com",
      password: "password123"
    )
    @other_user = User.create!(
      name: "Other User",
      email: "other_perspectives@example.com",
      password: "password123"
    )
    @current = @user.worries.create!(
      content: "Worried I will bomb tomorrow's presentation",
      category: "non_actionable",
      notes: "Slides are already done"
    )
    @past_match = @user.worries.create!(
      content: "Anxious about speaking at the quarterly review",
      category: "non_actionable",
      status: "completed",
      resolution_type: "faded",
      notes: "Went fine once I started talking",
      initial_intensity: 8,
      review_intensity: 3,
      completed_at: 3.days.ago
    )
    @pending_other = @user.worries.create!(
      content: "Need to renew passport",
      status: "pending"
    )
    @foreign_completed = @other_user.worries.create!(
      content: "Another user's presentation worry",
      status: "completed",
      resolution_type: "resolved",
      completed_at: 1.day.ago
    )
  end

  test "returns empty matches immediately without calling Gemini when no completed worries exist" do
    user_no_history = User.create!(
      name: "Fresh User",
      email: "fresh_user@example.com",
      password: "password123"
    )
    worry = user_no_history.worries.create!(content: "First ever worry")

    result = PastPerspectivesService.find_for(worry)
    assert_equal({ matches: [], checked_count: 0 }, result)
  end

  test "recent_completed_worries excludes current worry, pending worries, and other users" do
    candidates = PastPerspectivesService.recent_completed_worries(@current)
    assert_equal [ @past_match.id ], candidates.map(&:id)
  end

  test "extract_matches verifies candidate ownership, deduplicates, and hydrates Postgres fields" do
    candidates = [ @past_match ]
    gemini_parsed = {
      "matches" => [
        { "id" => @past_match.id, "reason" => "Last presentation worry faded once you began." },
        { "id" => @past_match.id, "reason" => "Duplicate should be ignored" },
        { "id" => @foreign_completed.id, "reason" => "Foreign worry must never leak" },
        { "id" => 999_999, "reason" => "Hallucinated id must be dropped" }
      ]
    }

    matches = PastPerspectivesService.extract_matches(gemini_parsed, candidates)
    assert_equal 1, matches.length

    match = matches.first
    assert_equal @past_match.id, match[:id]
    assert_equal @past_match.content, match[:content]
    assert_equal "faded", match[:resolution_type]
    assert_equal "Went fine once I started talking", match[:notes]
    assert_equal 8, match[:initial_intensity]
    assert_equal 3, match[:review_intensity]
    assert_equal "Last presentation worry faded once you began.", match[:reason]
  end
end
