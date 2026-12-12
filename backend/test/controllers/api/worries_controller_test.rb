require "test_helper"

class Api::WorriesControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "Test User",
      email: "worries_user@example.com",
      password: "password123"
    )
    @other_user = User.create!(
      name: "Other User",
      email: "other_user@example.com",
      password: "password123"
    )
    _, @token = Session.issue_for(@user)
    _, @other_token = Session.issue_for(@other_user)
  end

  test "requires authentication" do
    get "/api/worries", as: :json
    assert_response :unauthorized
  end

  test "creates, lists, updates, and deletes worries scoped to user" do
    post "/api/worries",
      params: { worry: { content: "Worried about Tuesday meeting" } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :created
    created = response.parsed_body["worry"]
    assert_equal "Worried about Tuesday meeting", created["content"]
    assert_equal "pending", created["status"]

    # Other user cannot see or modify this worry
    get "/api/worries", headers: { "Authorization" => "Bearer #{@other_token}" }, as: :json
    assert_response :success
    assert_equal 0, response.parsed_body["worries"].length

    patch "/api/worries/#{created['id']}",
      params: { worry: { status: "completed" } },
      headers: { "Authorization" => "Bearer #{@other_token}" },
      as: :json
    assert_response :not_found

    get "/api/worries", headers: { "Authorization" => "Bearer #{@token}" }, as: :json
    assert_response :success
    assert_equal 1, response.parsed_body["worries"].length

    patch "/api/worries/#{created['id']}",
      params: { worry: { status: "completed" } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    updated = response.parsed_body["worry"]
    assert_equal "completed", updated["status"]
    assert_not_nil updated["completed_at"]

    delete "/api/worries/#{created['id']}",
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :no_content

    get "/api/worries", headers: { "Authorization" => "Bearer #{@token}" }, as: :json
    assert_equal 0, response.parsed_body["worries"].length
  end

  test "returns 422 on blank worry content" do
    post "/api/worries",
      params: { worry: { content: "" } },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :unprocessable_entity
    assert response.parsed_body["errors"].present?
  end
end
