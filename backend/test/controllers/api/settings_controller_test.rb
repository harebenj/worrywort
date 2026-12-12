require "test_helper"

class Api::SettingsControllerTest < ActionDispatch::IntegrationTest
  setup do
    WorrySetting.delete_all
  end

  test "shows defaults and updates worry time and duration" do
    get "/api/settings", as: :json
    assert_response :success
    settings = response.parsed_body["settings"]
    assert_equal "18:00", settings["worry_time"]
    assert_equal 30, settings["worry_duration_minutes"]

    patch "/api/settings", params: {
      settings: { worry_time: "19:30", worry_duration_minutes: 20 }
    }, as: :json
    assert_response :success
    updated = response.parsed_body["settings"]
    assert_equal "19:30", updated["worry_time"]
    assert_equal 20, updated["worry_duration_minutes"]
  end

  test "returns 422 for invalid settings" do
    patch "/api/settings", params: {
      settings: { worry_time: "invalid", worry_duration_minutes: 10 }
    }, as: :json
    assert_response :unprocessable_entity
    assert response.parsed_body["errors"].present?
  end
end
