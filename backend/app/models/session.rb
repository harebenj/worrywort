require "digest"

class Session < ApplicationRecord
  belongs_to :user

  validates :token_digest, presence: true, uniqueness: true

  def self.digest(raw_token)
    Digest::SHA256.hexdigest(raw_token)
  end

  def self.issue_for(user, user_agent: nil)
    raw_token = SecureRandom.urlsafe_base64(32)
    session = user.sessions.create!(
      token_digest: digest(raw_token),
      user_agent: user_agent&.slice(0, 255),
      last_used_at: Time.current
    )
    [ session, raw_token ]
  end

  def self.find_by_raw_token(raw_token)
    return nil if raw_token.blank?

    includes(:user).find_by(token_digest: digest(raw_token))
  end

  def touch_last_used!
    return if last_used_at.present? && last_used_at > 5.minutes.ago

    update_column(:last_used_at, Time.current)
  end
end
