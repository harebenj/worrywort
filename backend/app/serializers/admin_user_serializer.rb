class AdminUserSerializer
  def self.call(user)
    new(user).as_json
  end

  def self.collection(users)
    users.map { |user| call(user) }
  end

  def initialize(user)
    @user = user
  end

  def as_json
    {
      id: @user.id,
      name: @user.name,
      email: @user.email,
      admin: @user.admin,
      invite_pending: @user.invite_pending?,
      invite_expires_at: @user.invite_expires_at,
      created_at: @user.created_at
    }
  end
end
