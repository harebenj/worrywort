require "test_helper"

class Api::PushSubscriptionsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "Test User",
      email: "push_test@example.com",
      password: "password123"
    )
    _, @token = Session.issue_for(@user)
  end

  test "registers and deletes push subscription" do
    get "/api/push_subscriptions",
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :success
    assert_equal 0, response.parsed_body["subscription_count"]

    post "/api/push_subscriptions",
      params: {
        subscription: {
          endpoint: "https://fcm.googleapis.com/fcm/send/sample-endpoint",
          p256dh: "sample-p256dh-key",
          auth: "sample-auth-key"
        }
      },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :created
    assert_equal true, response.parsed_body["subscribed"]
    assert_equal 1, response.parsed_body["subscription_count"]

    delete "/api/push_subscriptions",
      params: { endpoint: "https://fcm.googleapis.com/fcm/send/sample-endpoint" },
      headers: { "Authorization" => "Bearer #{@token}" },
      as: :json
    assert_response :no_content
    assert_equal 0, @user.push_subscriptions.count
  end
end
