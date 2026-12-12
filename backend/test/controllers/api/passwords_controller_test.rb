require "test_helper"

class Api::PasswordsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "Test User",
      email: "pw_test@example.com",
      password: "oldpassword123"
    )
    _, @token = Session.issue_for(@user)
    _, @other_token = Session.issue_for(@user)
  end

  test "updates password and invalidates other sessions" do
    patch "/api/password",
      params: {
        password: {
          current_password: "oldpassword123",
          password: "newpassword456",
          password_confirmation: "newpassword456"
        }
      },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success

    assert @user.reload.authenticate("newpassword456")

    get "/api/session", headers: { "Authorization" => "Bearer #{@token}" }, as: :json
    assert_response :success

    get "/api/session", headers: { "Authorization" => "Bearer #{@other_token}" }, as: :json
    assert_response :unauthorized
  end

  test "rejects wrong current password" do
    patch "/api/password",
      params: {
        password: {
          current_password: "wrong",
          password: "newpassword456",
          password_confirmation: "newpassword456"
        }
      },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :unprocessable_entity
  end
end
