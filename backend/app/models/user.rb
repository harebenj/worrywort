class User < ApplicationRecord
  has_secure_password

  has_many :sessions, dependent: :destroy
  has_many :worries, dependent: :destroy
  has_many :appraisals, dependent: :destroy
  has_many :worry_period_sessions, dependent: :destroy
  has_many :push_subscriptions, dependent: :destroy
  has_one :worry_setting, dependent: :destroy

  normalizes :email, with: ->(email) { email.strip.downcase }

  validates :name, presence: true, length: { maximum: 120 }
  validates :email, presence: true, uniqueness: { case_sensitive: false }, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: 8 }, if: -> { new_record? || password.present? }

  def settings_record
    worry_setting || create_worry_setting!
  rescue ActiveRecord::RecordNotUnique
    reload_worry_setting
  end
end
