require "test_helper"

class Api::SessionsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "Admin User",
      email: "admin@example.com",
      password: "password123",
      admin: true
    )
  end

  test "logs in, inspects session, and logs out" do
    post "/api/session", params: {
      session: { email: "ADMIN@EXAMPLE.COM", password: "password123" }
    }, as: :json
    assert_response :created

    token = response.parsed_body["token"]
    assert token.present?
    assert_equal "Admin User", response.parsed_body["user"]["name"]
    assert_equal true, response.parsed_body["user"]["admin"]

    get "/api/session", headers: { "Authorization" => "Bearer #{token}" }, as: :json
    assert_response :success
    assert_equal "admin@example.com", response.parsed_body["user"]["email"]

    delete "/api/session", headers: { "Authorization" => "Bearer #{token}" }, as: :json
    assert_response :no_content

    get "/api/session", headers: { "Authorization" => "Bearer #{token}" }, as: :json
    assert_response :unauthorized
  end

  test "rejects invalid credentials" do
    post "/api/session", params: {
      session: { email: "admin@example.com", password: "wrong" }
    }, as: :json
    assert_response :unauthorized
  end
end
