require "test_helper"

class Api::SettingsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "Test User",
      email: "settings_user@example.com",
      password: "password123"
    )
    @other_user = User.create!(
      name: "Other User",
      email: "other_settings@example.com",
      password: "password123"
    )
    _, @token = Session.issue_for(@user)
    _, @other_token = Session.issue_for(@other_user)
  end

  test "shows defaults and updates worry time and duration per user" do
    get "/api/settings", headers: { "Authorization" => "Bearer #{@token}" }, as: :json
    assert_response :success
    settings = response.parsed_body["settings"]
    assert_equal "18:00", settings["worry_time"]
    assert_equal 30, settings["worry_duration_minutes"]

    patch "/api/settings",
      params: { settings: { worry_time: "19:30", worry_duration_minutes: 20 } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    updated = response.parsed_body["settings"]
    assert_equal "19:30", updated["worry_time"]
    assert_equal 20, updated["worry_duration_minutes"]

    # Other user still has default settings
    get "/api/settings", headers: { "Authorization" => "Bearer #{@other_token}" }, as: :json
    assert_response :success
    assert_equal "18:00", response.parsed_body["settings"]["worry_time"]
  end

  test "returns 422 for invalid settings" do
    patch "/api/settings",
      params: { settings: { worry_time: "invalid", worry_duration_minutes: 10 } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :unprocessable_entity
    assert response.parsed_body["errors"].present?
  end
end
