require "test_helper"

class Api::WorryPeriodSessionsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "Session User",
      email: "worry_sessions_user@example.com",
      password: "password123"
    )
    @other_user = User.create!(
      name: "Other User",
      email: "worry_sessions_other@example.com",
      password: "password123"
    )
    _, @token = Session.issue_for(@user)
    _, @other_token = Session.issue_for(@other_user)
  end

  test "requires authentication" do
    get "/api/worry_period_sessions", as: :json
    assert_response :unauthorized
  end

  test "creates, updates grounding_activity, lists own sessions, and scopes ownership" do
    post "/api/worry_period_sessions",
      params: {
        worry_period_session: {
          session_date: "2026-12-20",
          duration_minutes: 30,
          resolved_count: 3,
          faded_count: 1,
          broken_down_count: 2
        }
      },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :created
    created = response.parsed_body["session"]
    assert_equal "2026-12-20", created["session_date"]
    assert_equal 3, created["resolved_count"]
    assert_equal 1, created["faded_count"]
    assert_nil created["grounding_activity"]

    patch "/api/worry_period_sessions/#{created['id']}",
      params: { worry_period_session: { grounding_activity: "walk" } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    assert_equal "walk", response.parsed_body["session"]["grounding_activity"]

    # Other user cannot modify this session
    patch "/api/worry_period_sessions/#{created['id']}",
      params: { worry_period_session: { grounding_activity: "breathe" } },
      headers: { "Authorization" => "Bearer #{@other_token}" },
      as: :json
    assert_response :not_found

    # Invalid grounding activity returns 422
    patch "/api/worry_period_sessions/#{created['id']}",
      params: { worry_period_session: { grounding_activity: "invalid" } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :unprocessable_entity

    get "/api/worry_period_sessions",
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    assert_equal 1, response.parsed_body["sessions"].length

    get "/api/worry_period_sessions",
      headers: { "Authorization" => "Bearer #{@other_token}" },
      as: :json
    assert_response :success
    assert_equal 0, response.parsed_body["sessions"].length
  end
end
