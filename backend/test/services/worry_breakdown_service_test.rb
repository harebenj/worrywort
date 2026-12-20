require "test_helper"

class WorryBreakdownServiceTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(
      name: "Test User",
      email: "breakdown_test@example.com",
      password: "password123"
    )
    @worry = @user.worries.create!(
      content: "I won't be ready for my wedding",
      notes: "Ceremony is in 4 months"
    )
    @worry.sub_worries.create!(content: "Confirm guest list", user: @user)
  end

  test "build_request_payload includes notes, category guidance, and excludes duplicates context" do
    @worry.category = "non_actionable"
    payload = WorryBreakdownService.build_request_payload(@worry)
    text = payload.dig(:contents, 0, :parts, 0, :text)
    assert_includes text, "I won't be ready for my wedding"
    assert_includes text, "Hypothetical or uncontrollable worry"
    assert_includes text, "Ceremony is in 4 months"
    assert_includes text, "Confirm guest list"
    assert_equal "application/json", payload.dig(:generationConfig, :responseMimeType)
  end

  test "parse_suggestions filters existing duplicates and normalizes timing" do
    gemini_json = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: {
                  suggestions: [
                    { content: "Confirm guest list", timing: "this_period" },
                    { content: "Email photographer timeline", timing: "this_period" },
                    { content: "Check suit fitting dates", timing: "next_period" },
                    { content: "   ", timing: "this_period" }
                  ]
                }.to_json
              }
            ]
          }
        }
      ]
    }.to_json

    results = WorryBreakdownService.parse_suggestions(gemini_json, @worry)
    assert_equal 2, results.length
    assert_equal({ content: "Email photographer timeline", timing: "this_period" }, results[0])
    assert_equal({ content: "Check suit fitting dates", timing: "next_period" }, results[1])
  end

  test "raises MissingApiKeyError when key is absent" do
    original_env = ENV["GEMINI_API_KEY"]
    ENV["GEMINI_API_KEY"] = nil
    creds = Rails.application.credentials
    original_dig = creds.method(:dig)
    creds.define_singleton_method(:dig) { |*_args| nil }

    assert_raises(WorryBreakdownService::MissingApiKeyError) do
      WorryBreakdownService.suggest_for(@worry)
    end
  ensure
    ENV["GEMINI_API_KEY"] = original_env
    creds.define_singleton_method(:dig, original_dig) if creds && original_dig
  end
end
