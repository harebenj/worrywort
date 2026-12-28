require "test_helper"

class Api::InvitesControllerTest < ActionDispatch::IntegrationTest
  setup do
    @invited = User.create!(
      name: "Invited Friend",
      email: "friend_invite@example.com",
      password: SecureRandom.base58(32)
    )
    @token = @invited.issue_invite!
  end

  test "shows valid invite and rejects invalid or expired invite tokens" do
    get "/api/invites/#{@token}", as: :json
    assert_response :success
    assert_equal "Invited Friend", response.parsed_body.dig("invite", "name")
    assert_equal "friend_invite@example.com", response.parsed_body.dig("invite", "email")

    get "/api/invites/not-a-real-token", as: :json
    assert_response :not_found

    @invited.update!(invite_expires_at: 1.minute.ago)
    get "/api/invites/#{@token}", as: :json
    assert_response :not_found
  end

  test "accept validates password, sets new password, signs user in, and invalidates link" do
    post "/api/invites/#{@token}/accept",
      params: { invite: { password: "short", password_confirmation: "short" } },
      as: :json
    assert_response :unprocessable_entity

    post "/api/invites/#{@token}/accept",
      params: { invite: { password: "myStrongPassword1", password_confirmation: "mismatch" } },
      as: :json
    assert_response :unprocessable_entity

    post "/api/invites/#{@token}/accept",
      params: { invite: { password: "myStrongPassword1", password_confirmation: "myStrongPassword1" } },
      as: :json
    assert_response :success
    session_token = response.parsed_body["token"]
    assert session_token.present?
    assert_equal @invited.id, response.parsed_body.dig("user", "id")

    @invited.reload
    assert_equal false, @invited.invite_pending?
    assert_not_nil @invited.invite_accepted_at
    assert_nil @invited.invite_token_digest

    # Link cannot be reused
    post "/api/invites/#{@token}/accept",
      params: { invite: { password: "anotherPassword1", password_confirmation: "anotherPassword1" } },
      as: :json
    assert_response :not_found

    # User can now sign in with the password they chose
    post "/api/session",
      params: { session: { email: "friend_invite@example.com", password: "myStrongPassword1" } },
      as: :json
    assert_response :created
  end
end
