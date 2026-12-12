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
end
