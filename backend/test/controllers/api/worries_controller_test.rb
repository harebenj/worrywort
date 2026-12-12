require "test_helper"

class Api::WorriesControllerTest < ActionDispatch::IntegrationTest
  setup do
    Worry.delete_all
  end

  test "creates, lists, updates, and deletes worries" do
    post "/api/worries", params: { worry: { content: "Worried about Tuesday meeting" } }, as: :json
    assert_response :created
    created = response.parsed_body["worry"]
    assert_equal "Worried about Tuesday meeting", created["content"]
    assert_equal "pending", created["status"]

    get "/api/worries", as: :json
    assert_response :success
    assert_equal 1, response.parsed_body["worries"].length

    patch "/api/worries/#{created['id']}", params: { worry: { status: "completed" } }, as: :json
    assert_response :success
    updated = response.parsed_body["worry"]
    assert_equal "completed", updated["status"]
    assert_not_nil updated["completed_at"]

    delete "/api/worries/#{created['id']}", as: :json
    assert_response :no_content

    get "/api/worries", as: :json
    assert_equal 0, response.parsed_body["worries"].length
  end

  test "returns 422 on blank worry content" do
    post "/api/worries", params: { worry: { content: "" } }, as: :json
    assert_response :unprocessable_entity
    assert response.parsed_body["errors"].present?
  end
end
