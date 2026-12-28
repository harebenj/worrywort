require "test_helper"

class Api::Admin::UsersControllerTest < ActionDispatch::IntegrationTest
  setup do
    @admin = User.create!(
      name: "Admin User",
      email: "admin_mgr@example.com",
      password: "password123",
      admin: true
    )
    @member = User.create!(
      name: "Regular Member",
      email: "member@example.com",
      password: "password123",
      admin: false
    )
    _, @admin_token = Session.issue_for(@admin)
    _, @member_token = Session.issue_for(@member)
  end

  test "forbids non-admin users" do
    get "/api/admin/users", headers: { "Authorization" => "Bearer #{@member_token}" }, as: :json
    assert_response :forbidden

    post "/api/admin/users",
      params: { user: { name: "New Person", email: "new@example.com", password: "password123" } },
      headers: { "Authorization" => "Bearer #{@member_token}" },
      as: :json
    assert_response :forbidden

    delete "/api/admin/users/#{@admin.id}",
      headers: { "Authorization" => "Bearer #{@member_token}" },
      as: :json
    assert_response :forbidden
  end

  test "admin can list, create, and delete other users, but not self" do
    get "/api/admin/users", headers: { "Authorization" => "Bearer #{@admin_token}" }, as: :json
    assert_response :success
    assert_equal 2, response.parsed_body["users"].length

    post "/api/admin/users",
      params: {
        user: {
          name: "Friend One",
          email: "friend@example.com",
          password: "tempPassword99",
          admin: false
        }
      },
      headers: { "Authorization" => "Bearer #{@admin_token}" },
      as: :json
    assert_response :created
    created = response.parsed_body["user"]
    assert_equal "Friend One", created["name"]
    assert_equal "friend@example.com", created["email"]
    assert_equal false, created["admin"]
    assert_not_nil User.find(created["id"]).worry_setting

    # Cannot delete self
    delete "/api/admin/users/#{@admin.id}",
      headers: { "Authorization" => "Bearer #{@admin_token}" },
      as: :json
    assert_response :unprocessable_entity

    # Can delete another user
    delete "/api/admin/users/#{created['id']}",
      headers: { "Authorization" => "Bearer #{@admin_token}" },
      as: :json
    assert_response :no_content
    assert_nil User.find_by(id: created["id"])
  end

  test "validates new user fields" do
    post "/api/admin/users",
      params: {
        user: {
          name: "Short PW",
          email: "short@example.com",
          password: "123"
        }
      },
      headers: { "Authorization" => "Bearer #{@admin_token}" },
      as: :json
    assert_response :unprocessable_entity
    assert response.parsed_body["errors"].present?
  end

  test "creates invite-only user without password and can reissue invite link" do
    post "/api/admin/users",
      params: {
        user: {
          name: "Invited Friend",
          email: "invited@example.com",
          admin: false
        }
      },
      headers: { "Authorization" => "Bearer #{@admin_token}" },
      as: :json
    assert_response :created
    created = response.parsed_body["user"]
    invite_token = response.parsed_body["invite_token"]
    assert_equal true, created["invite_pending"]
    assert invite_token.present?

    user = User.find(created["id"])
    assert_equal user.id, User.find_by_invite_token(invite_token).id

    post "/api/admin/users/#{created['id']}/reinvite",
      headers: { "Authorization" => "Bearer #{@admin_token}" },
      as: :json
    assert_response :success
    new_token = response.parsed_body["invite_token"]
    assert new_token.present?
    assert_not_equal invite_token, new_token
    assert_nil User.find_by_invite_token(invite_token)
    assert_equal user.id, User.find_by_invite_token(new_token).id
  end
end
